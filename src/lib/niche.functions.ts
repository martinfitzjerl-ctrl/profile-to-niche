import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { PROMPT_VERSION, firstVideosJsonSchema, firstVideosSchema, postingPlanSchema, previewJsonSchema, resolvePreview, type NichePreviewData } from "./report-contract";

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
  firstVideos: { hook: string; idea: string }[];
  postingPlan: string;
  preview: NichePreviewData;
  bestPlatforms: string[];
  monetization: string[];
  relatedLiveTrends: string[];
  searchKeyword: string;
  trendSeries: number[];
  growthPct: number;
  trendSource: "google_trends" | "ai_estimate";
  lowVolume: boolean;
};

export type LiveTrend = { title: string; traffic: string };

export type NicheResult = { niches: Niche[]; liveTrends: LiveTrend[]; fetchedAt: string; cacheKey: string; promptVersion: number };

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h result cache
const TRENDS_TTL_MS = 60 * 60 * 1000; // 1h live trends cache
const KEYWORD_TRENDS_TTL_MS = 24 * 60 * 60 * 1000; // 24h per-keyword SerpApi cache
const HOURLY_LIMIT = 5;
const DAILY_LIMIT = 30;
const GLOBAL_DAILY_LIMIT = 300;
const RATE_LIMIT_MSG = "You've hit the free limit for now — try again in an hour.";

type Admin = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

async function getAdmin(): Promise<Admin> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function buildCacheKey(data: ProfileInput): Promise<string> {
  const norm = (a: string[]) => a.map((s) => s.trim().toLowerCase()).sort();
  // Versioned prompt/output contract prevents serving incompatible reports.
  const canonical = JSON.stringify({
    v: PROMPT_VERSION,
    interests: norm(data.interests),
    hobbies: norm(data.hobbies),
    platforms: norm(data.platforms),
    background: data.background.trim().toLowerCase(),
    goal: data.goal.trim().toLowerCase(),
    region: data.region,
  });
  return sha256(canonical);
}

function getClientIp(): string {
  const xff = getRequestHeader("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const cf = getRequestHeader("cf-connecting-ip");
  if (cf) return cf.trim();
  return "unknown";
}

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

async function getCachedTrends(admin: Admin, geo: string): Promise<LiveTrend[]> {
  const { data } = await admin
    .from("trends_cache")
    .select("trends, fetched_at")
    .eq("geo", geo)
    .maybeSingle();
  if (data && Date.now() - new Date(data.fetched_at).getTime() < TRENDS_TTL_MS) {
    return data.trends as LiveTrend[];
  }
  const trends = await fetchLiveTrends(geo);
  await admin
    .from("trends_cache")
    .upsert({ geo, trends, fetched_at: new Date().toISOString() });
  return trends;
}

async function getCachedResult(admin: Admin, cacheKey: string): Promise<NicheResult | null> {
  const { data } = await admin
    .from("niche_cache")
    .select("result, created_at")
    .eq("cache_key", cacheKey)
    .maybeSingle();
  if (data && Date.now() - new Date(data.created_at).getTime() < CACHE_TTL_MS) {
    return data.result as NicheResult;
  }
  return null;
}

async function bumpWindow(admin: Admin, ip: string, windowStart: Date): Promise<number> {
  const { data: existing } = await admin
    .from("rate_limits")
    .select("count")
    .eq("ip", ip)
    .eq("window_start", windowStart.toISOString())
    .maybeSingle();
  const next = (existing?.count ?? 0) + 1;
  await admin
    .from("rate_limits")
    .upsert({ ip, window_start: windowStart.toISOString(), count: next });
  return next;
}

async function checkRateLimit(admin: Admin, ip: string): Promise<void> {
  const now = new Date();
  const hourStart = new Date(now);
  hourStart.setMinutes(0, 0, 0);
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);

  const hourly = await bumpWindow(admin, ip, hourStart);
  if (hourly > HOURLY_LIMIT) throw new Error(RATE_LIMIT_MSG);

  const daily = await bumpWindow(admin, ip, dayStart);
  if (daily > DAILY_LIMIT) throw new Error(RATE_LIMIT_MSG);

  const globalDaily = await bumpWindow(admin, "__global__", dayStart);
  if (globalDaily > GLOBAL_DAILY_LIMIT) throw new Error(RATE_LIMIT_MSG);
}

async function opportunisticCleanup(admin: Admin): Promise<void> {
  if (Math.random() >= 0.01) return;
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  await Promise.all([
    admin.from("rate_limits").delete().lt("window_start", twoDaysAgo),
    admin.from("niche_cache").delete().lt("created_at", sevenDaysAgo),
    admin.from("trends_cache").delete().lt("fetched_at", sevenDaysAgo),
    admin.from("keyword_trends").delete().lt("fetched_at", sevenDaysAgo),
  ]);
}

// --- Real per-niche trend scoring via SerpApi Google Trends ---

type SerpApiTimelinePoint = { values?: { value?: string; extracted_value?: number }[] };

async function fetchKeywordSeries(keyword: string, geo: string): Promise<number[] | null> {
  const apiKey = process.env["SERPAPI_KEY"];
  if (!apiKey) return null;
  try {
    const url =
      `https://serpapi.com/search.json?engine=google_trends&q=${encodeURIComponent(keyword)}` +
      `&geo=${encodeURIComponent(geo)}&date=today%205-y&data_type=TIMESERIES&api_key=${apiKey}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return null;
    const json = (await res.json()) as { interest_over_time?: { timeline_data?: SerpApiTimelinePoint[] } };
    const timeline = json.interest_over_time?.timeline_data;
    if (!Array.isArray(timeline) || timeline.length === 0) return null;
    const series = timeline.map((p) => {
      const v = p.values?.[0];
      const n = typeof v?.extracted_value === "number" ? v.extracted_value : parseInt(String(v?.value ?? "0"), 10);
      return Number.isFinite(n) ? n : 0;
    });
    return series.length >= 65 ? series : null;
  } catch {
    return null;
  }
}

async function getKeywordSeries(admin: Admin, keyword: string, geo: string): Promise<number[] | null> {
  const key = keyword.trim().toLowerCase();
  if (!key) return null;
  const { data } = await admin
    .from("keyword_trends")
    .select("series, fetched_at")
    .eq("keyword", key)
    .eq("geo", geo)
    .maybeSingle();
  const cachedSeries = data?.series as number[] | undefined;
  if (
    data && cachedSeries &&
    cachedSeries.length >= 65 &&
    Date.now() - new Date(data.fetched_at).getTime() < KEYWORD_TRENDS_TTL_MS
  ) {
    return cachedSeries;
  }
  const series = await fetchKeywordSeries(keyword, geo);
  if (series) {
    await admin
      .from("keyword_trends")
      .upsert({ keyword: key, geo, series, fetched_at: new Date().toISOString() });
  }
  return series;
}

type RealTrend = {
  trendScore: number;
  trendDirection: Niche["trendDirection"];
  growthPct: number;
  lowVolume: boolean;
  trendSeries: number[];
};

export function computeRealTrend(series: number[]): RealTrend {
  const trendSeries = series.slice(-52);
  const avg = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const lastAvg = avg(series.slice(-13));
  const priorAvg = avg(series.slice(-65, -52)); // same 13 weeks one year earlier
  // Both windows under 5 = too little search volume for a growth reading to mean anything.
  const lowVolume = lastAvg < 5 && priorAvg < 5;
  const raw = lowVolume ? 0 : ((lastAvg - priorAvg) / Math.max(priorAvg, 5)) * 100;
  const growthPct = Math.min(300, Math.max(-95, Math.round(raw * 10) / 10));
  const momentum = Math.min(100, Math.max(0, 50 + growthPct / 2));
  return {
    trendScore: Math.round(0.5 * lastAvg + 0.5 * momentum),
    trendDirection: lowVolume ? "steady" : growthPct > 10 ? "rising" : growthPct < -10 ? "cooling" : "steady",
    growthPct,
    lowVolume,
    trendSeries,
  };
}

async function applyRealTrends(admin: Admin, niches: Niche[], geo: string): Promise<Niche[]> {
  const scored = await Promise.all(
    niches.map(async (n): Promise<Niche> => {
      const series = await getKeywordSeries(admin, n.searchKeyword, geo);
      if (!series)
        return {
          ...n,
          trendScore: Math.min(n.trendScore, 50),
          trendSeries: [],
          growthPct: 0,
          lowVolume: false,
          trendSource: "ai_estimate",
        };
      const real = computeRealTrend(series);
      return { ...n, ...real, trendSource: "google_trends" };
    }),
  );
  // Verified Google Trends data always ranks above AI estimates.
  scored.sort(
    (a, b) =>
      (a.trendSource === "google_trends" ? 0 : 1) - (b.trendSource === "google_trends" ? 0 : 1) ||
      b.matchScore + b.trendScore - (a.matchScore + a.trendScore),
  );
  return scored;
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
          "contentIdeas", "bestPlatforms", "monetization", "relatedLiveTrends", "searchKeyword", "firstVideos", "postingPlan", "preview",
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
          firstVideos: firstVideosJsonSchema,
          postingPlan: str,
          preview: previewJsonSchema,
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

    const admin = await getAdmin();
    const cacheKey = await buildCacheKey(data);

    const cached = await getCachedResult(admin, cacheKey);
    if (cached) return cached;

    await checkRateLimit(admin, getClientIp());
    void opportunisticCleanup(admin).catch(() => {});

    const liveTrends = await getCachedTrends(admin, data.region);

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
- relatedLiveTrends: only items copied verbatim from the live list directly about this niche's topic. Exclude generic or unrelated trends, including unrelated weather, news, or sports results. Prefer an empty array over any weak match.
- The 5 niches must span at least 3 different combinations of this creator's interests/hobbies, with no more than 2 niches built on the same primary topic.
- contentIdeas: 4 concrete post ideas. bestPlatforms: 2-3. monetization: 3.
- firstVideos: exactly 3 objects with hook (the first spoken line, under 15 words) and idea (one sentence). Make each immediately actionable for this creator.
- postingPlan: one sentence with a concrete posting cadence and formats, e.g. "Post 3 times a week: 2 short videos + 1 carousel".
- preview: suggest a channel handle (3–24 lowercase letters, digits, "." or "_", no @), an integer accentHue from 0–359 fitting the niche's mood, and primaryIcon and secondaryIcon from the provided enum. preview.handle must be brand-safe and not imitate a real person or brand.
- primaryIcon = the single most recognizable object of the niche's subject (photography → camera, cooking → chef-hat, fitness → dumbbell). secondaryIcon = the niche's twist or audience (e.g. dog for dog-friendly fishing, piggy-bank for budget). They must be different.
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
    for (const niche of parsed.niches) {
      niche.firstVideos = firstVideosSchema.parse(niche.firstVideos);
      niche.postingPlan = postingPlanSchema.parse(niche.postingPlan);
      niche.preview = resolvePreview(niche.preview, niche.name);
    }
    const niches = await applyRealTrends(admin, parsed.niches, data.region);
    const result: NicheResult = { niches, liveTrends, fetchedAt: new Date().toISOString(), cacheKey, promptVersion: PROMPT_VERSION };

    await admin
      .from("niche_cache")
      .upsert({ cache_key: cacheKey, result, created_at: new Date().toISOString() });

    return result;
  });
