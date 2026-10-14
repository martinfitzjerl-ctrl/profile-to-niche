import { createServerFn } from "@tanstack/react-start";

export type ProfileInput = {
  interests: string[];
  hobbies: string[];
  background: string;
  platforms: string[];
  goal: string;
  region: string;
};

export type Niche = {
  name: string;
  tagline: string;
  matchScore: number;
  trendScore: number;
  trendDirection: "rising" | "steady" | "cooling";
  whyYou: string;
  audience: string;
  contentIdeas: string[];
  bestPlatforms: string[];
  monetization: string[];
  relatedLiveTrends: string[];
  searchKeyword: string;
};

export type LiveTrend = { title: string; traffic: string };

export type NicheResult = { niches: Niche[]; liveTrends: LiveTrend[]; fetchedAt: string };

async function fetchLiveTrends(geo: string): Promise<LiveTrend[]> {
  try {
    const res = await fetch(`https://trends.google.com/trending/rss?geo=${encodeURIComponent(geo)}`);
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.split("<item>").slice(1, 26);
    return items
      .map((it) => ({
        title: (it.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "").trim(),
        traffic: (it.match(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/)?.[1] ?? "").trim(),
      }))
      .filter((t) => t.title);
  } catch {
    return [];
  }
}

const str = { type: "string" };
const strArr = { type: "array", items: str };
const schema = {
  type: "object",
  additionalProperties: false,
  required: ["niches"],
  properties: {
    niches: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "name", "tagline", "matchScore", "trendScore", "trendDirection", "whyYou", "audience",
          "contentIdeas", "bestPlatforms", "monetization", "relatedLiveTrends", "searchKeyword",
        ],
        properties: {
          name: str,
          tagline: str,
          matchScore: { type: "integer" },
          trendScore: { type: "integer" },
          trendDirection: { type: "string", enum: ["rising", "steady", "cooling"] },
          whyYou: str,
          audience: str,
          contentIdeas: strArr,
          bestPlatforms: strArr,
          monetization: strArr,
          relatedLiveTrends: strArr,
          searchKeyword: str,
        },
      },
    },
  },
};

export const findNiches = createServerFn({ method: "POST" })
  .inputValidator((input: ProfileInput) => {
    const clean = (a: unknown) =>
      Array.isArray(a) ? a.map((s) => String(s).slice(0, 60)).slice(0, 15) : [];
    return {
      interests: clean(input.interests),
      hobbies: clean(input.hobbies),
      background: String(input.background ?? "").slice(0, 800),
      platforms: clean(input.platforms),
      goal: String(input.goal ?? "").slice(0, 100),
      region: /^[A-Z]{2}$/.test(input.region) ? input.region : "US",
    };
  })
  .handler(async ({ data }): Promise<NicheResult> => {
    const key = process.env['LOVABLE_API_KEY'];
    if (!key) throw new Error("AI is not configured.");
    const liveTrends = await fetchLiveTrends(data.region);

    const prompt = `You are a social media strategist. Find the 5 best content niches for this creator.

CREATOR PROFILE
Interests: ${data.interests.join(", ") || "n/a"}
Hobbies: ${data.hobbies.join(", ") || "n/a"}
Background / skills: ${data.background || "n/a"}
Preferred platforms: ${data.platforms.join(", ") || "any"}
Goal: ${data.goal || "grow an audience"}

LIVE GOOGLE TRENDS (today's top searches in ${data.region}, with approx. search volume):
${liveTrends.map((t) => `- ${t.title} (${t.traffic})`).join("\n") || "unavailable"}

Rules:
- Niches must be specific (e.g. "Budget van-life cooking", not "Food").
- matchScore 0-100 = fit with the profile. trendScore 0-100 = current demand/momentum based on your knowledge of 2025-2026 search & social trends plus the live list.
- relatedLiveTrends: only items copied verbatim from the live list that the niche could ride; empty array if none.
- contentIdeas: 4 concrete post ideas. bestPlatforms: 2-3. monetization: 3.
- searchKeyword: a short Google Trends search term for the niche.
- Sort by combined score, best first.`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": key,
        Authorization: `Bearer ${key}`,
        "X-Lovable-AIG-SDK": "fetch",
      },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        input: [{ role: "user", content: prompt }],
        reasoning: { effort: "low" },
        store: false,
        stream: true,
        text: { format: { type: "json_schema", name: "niches", strict: true, schema } },
      }),
    });

    if (!res.ok || !res.body) {
      const body = await res.text().catch(() => "");
      if (res.status === 429) throw new Error("Too many requests right now. Please try again in a minute.");
      if (res.status === 402) throw new Error("AI credits have run out for this workspace.");
      throw new Error(`AI request failed (${res.status}). ${body.slice(0, 200)}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let text = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const ev = JSON.parse(payload);
          if (ev.type === "response.output_text.delta") text += ev.delta ?? "";
          if (ev.type === "response.refusal.delta") throw new Error("The AI declined this request.");
          if (ev.type === "error" || ev.type === "response.failed")
            throw new Error(ev.error?.message ?? ev.response?.error?.message ?? "AI error");
        } catch (e) {
          if (e instanceof SyntaxError) continue;
          throw e;
        }
      }
    }

    const parsed = JSON.parse(text) as { niches: Niche[] };
    return { niches: parsed.niches, liveTrends, fetchedAt: new Date().toISOString() };
  });
