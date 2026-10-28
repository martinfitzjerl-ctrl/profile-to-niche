import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, Flame, Loader2, Sparkles, TrendingDown, TrendingUp, Minus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ReportRating } from "@/components/report-rating";
import { NichePreview } from "@/components/niche-preview";
import { NicheIllustration } from "@/components/niche-illustration";
import { DevelopingSamBrand } from "@/components/developingsam-brand";
import { findNiches, type NicheResult, type Niche } from "@/lib/niche.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NicheFinder by DevelopingSam — Find your social media niche" },
      { name: "description", content: "Find your social media niche with DevelopingSam. Match your interests, hobbies and experience with practical content ideas and Google Trends signals." },
      { property: "og:title", content: "NicheFinder by DevelopingSam — Find your social media niche" },
      { property: "og:description", content: "Creator-to-creator niche matches, practical starting ideas and Google Trends signals from NicheFinder by DevelopingSam." },
      { property: "og:url", content: "https://profile-to-niche.lovable.app" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://profile-to-niche.lovable.app" }],
  }),
  component: Index,
});

const INTERESTS = ["Tech", "Fitness", "Fashion", "Food", "Travel", "Finance", "Gaming", "Beauty", "Parenting", "Music", "Art", "Books", "Wellness", "Pets", "DIY", "Cars", "Sports", "Comedy", "Education", "Sustainability"];
const HOBBIES = ["Cooking", "Hiking", "Photography", "Gardening", "Reading", "Painting", "Running", "Yoga", "Thrifting", "Coding", "Board games", "Fishing", "Knitting", "Dancing", "Skincare", "Investing"];
const PLATFORMS = ["TikTok", "Instagram", "YouTube", "X", "LinkedIn", "Pinterest", "Twitch", "Threads"];
const GOALS = ["Grow an audience", "Earn income", "Build a personal brand", "Promote my business", "Just for fun"];
const REGIONS: [string, string][] = [["US", "United States"], ["GB", "United Kingdom"], ["CA", "Canada"], ["AU", "Australia"], ["IN", "India"], ["NG", "Nigeria"], ["DE", "Germany"], ["BR", "Brazil"]];

function ChipPicker({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const [custom, setCustom] = useState("");
  const all = [...options, ...value.filter((v) => !options.includes(v))];
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o]);
  const add = () => {
    const c = custom.trim();
    if (c && !value.includes(c)) onChange([...value, c]);
    setCustom("");
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {all.map((o) => (
          <Button key={o} variant="outline" type="button" className="chip" data-on={value.includes(o)} aria-pressed={value.includes(o)} onClick={() => toggle(o)}>{o}</Button>
        ))}
      </div>
      <div className="flex gap-2">
        <Input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Add your own…"
          onKeyDown={(e: KeyboardEvent) => e.key === "Enter" && (e.preventDefault(), add())} />
        <Button type="button" variant="secondary" onClick={add}>Add</Button>
      </div>
    </div>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex-1">
      <div className="flex justify-between text-xs text-muted-foreground"><span>{label}</span><span className="font-semibold text-foreground">{value}</span></div>
      <div className="mt-1 h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const w = 120;
  const h = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pts = values
    .map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - min) / range) * (h - 4)).toFixed(1)}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-8 w-full text-primary" aria-hidden>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function NicheCard({ n, i, region }: { n: Niche; i: number; region: string }) {
  const [showPreview, setShowPreview] = useState(i < 3);
  const Dir = n.trendDirection === "rising" ? TrendingUp : n.trendDirection === "cooling" ? TrendingDown : Minus;
  return (
    <article className={`rounded-2xl border bg-card ${i === 0 ? "brand-top-match" : ""}`}>
      <NicheIllustration name={n.name} tagline={n.tagline} preview={n.preview} />
      <div className="p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">{i === 0 ? "Top match" : `Match #${i + 1}`}</p>
          <h3 className="text-2xl font-extrabold leading-tight">{n.name}</h3>
          <p className="text-muted-foreground mt-1">{n.tagline}</p>
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${n.trendDirection === "rising" ? "bg-cta text-cta-foreground" : "bg-secondary"}`}>
          <Dir className="size-3.5" />{n.trendDirection}
        </span>
      </div>
      <div className="flex gap-4"><Score label="Your fit" value={n.matchScore} /><Score label="Trend demand" value={n.trendScore} /></div>
      <div className="space-y-1.5">
        {n.trendSource === "google_trends" && n.trendSeries.length > 1 && <Sparkline values={n.trendSeries} />}
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">{n.trendSource === "google_trends" ? "Google Trends · YoY growth" : "Estimated"}</span>
          {n.trendSource === "google_trends" &&
            (n.lowVolume ? (
              <span className="text-muted-foreground">Low search volume</span>
            ) : (
              <span className={`font-semibold ${n.growthPct >= 0 ? "text-link" : "text-destructive"}`}>
                {n.growthPct >= 0 ? "+" : ""}{n.growthPct}{n.growthPct === 300 ? "%+" : "%"}
              </span>
            ))}
        </div>
      </div>
      <p className="text-sm"><span className="font-semibold">Why you: </span>{n.whyYou}</p>
      <p className="text-sm"><span className="font-semibold">Audience: </span>{n.audience}</p>
      <div className={showPreview ? "flex flex-col items-center gap-5 sm:flex-row sm:items-start" : ""}>
        {showPreview && <NichePreview name={n.name} preview={n.preview} bestPlatforms={n.bestPlatforms} firstVideos={n.firstVideos} postingPlan={n.postingPlan} />}
        <div className="min-w-0 w-full flex-1">
        <h4 className="text-sm font-semibold mb-2">Start here</h4>
        <ol className="space-y-3 list-decimal pl-5 text-sm">
          {n.firstVideos.map((video, index) => <li key={index}><p className="font-semibold">“{video.hook}”</p><p className="text-muted-foreground mt-0.5">{video.idea}</p></li>)}
        </ol>
        <p className="text-sm mt-3"><span className="font-semibold">Posting plan: </span>{n.postingPlan}</p>
        {i >= 3 && <Button type="button" variant="ghost" size="sm" className="mt-3" aria-expanded={showPreview} onClick={() => setShowPreview((shown) => !shown)}><Sparkles />{showPreview ? "Hide preview" : "Show preview"}</Button>}
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold mb-2">Post ideas</p>
        <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">{n.contentIdeas.map((c) => <li key={c}>{c}</li>)}</ul>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div><p className="font-semibold mb-1">Best on</p><p className="text-muted-foreground">{n.bestPlatforms.join(", ")}</p></div>
        <div><p className="font-semibold mb-1">Earn via</p><p className="text-muted-foreground">{n.monetization.join(", ")}</p></div>
      </div>
      {n.relatedLiveTrends.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Flame className="size-4 text-accent" />
          {n.relatedLiveTrends.map((t) => <span key={t} className="rounded-full bg-accent/15 text-accent px-2 py-0.5">{t}</span>)}
        </div>
      )}
      <a className="inline-flex items-center gap-1.5 text-sm font-semibold text-link hover:underline" target="_blank" rel="noreferrer"
        href={`https://trends.google.com/trends/explore?date=today%2012-m&geo=${region}&q=${encodeURIComponent(n.searchKeyword)}`}>
        See “{n.searchKeyword}” on Google Trends <ExternalLink className="size-3.5" />
      </a>
      </div>
    </article>
  );
}

function Index() {
  const run = useServerFn(findNiches);
  const [step, setStep] = useState(0);
  const [interests, setInterests] = useState<string[]>([]);
  const [hobbies, setHobbies] = useState<string[]>([]);
  const [background, setBackground] = useState("");
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [goal, setGoal] = useState<string>(GOALS[0] ?? "Grow an audience");
  const [region, setRegion] = useState("US");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NicheResult | null>(null);

  const steps = [
    { title: "What are you into?", hint: "Pick every topic you could talk about for hours.", ok: interests.length > 0 },
    { title: "Your hobbies", hint: "What you actually do in your free time.", ok: hobbies.length > 0 },
    { title: "Your background", hint: "Job, skills, life experience, what makes you different.", ok: background.trim().length > 10 },
    { title: "Where & why", hint: "Platforms, goal, and the region to pull live trends from.", ok: true },
  ];

  const submit = async () => {
    setLoading(true); setError(null);
    try {
      const r = await run({ data: { interests, hobbies, background, platforms, goal, region } });
      setResult(r);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setLoading(false); }
  };

  if (result) {
    return (
      <DevelopingSamBrand resultsReady={true}><main className="mx-auto max-w-3xl px-5 py-10 space-y-8">
        <header className="space-y-3">
          <p className="inline-flex items-center gap-2 text-sm text-primary font-semibold"><Sparkles className="size-4" />Your niche report</p>
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-[1.05]">Here's where you'll stand out.</h1>
          <p className="text-muted-foreground">Scored on your profile and {result.liveTrends.length} live Google Trends searches ({REGIONS.find((r) => r[0] === region)?.[1]}).</p>
        </header>
        <div className="space-y-5">{result.niches.map((n, i) => <NicheCard key={n.name} n={n} i={i} region={region} />)}</div>
        <ReportRating key={result.cacheKey} cacheKey={result.cacheKey} />
        {result.liveTrends.length > 0 && (
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="text-xl font-bold mb-3 flex items-center gap-2"><Flame className="size-5 text-accent" />Trending on Google right now</h2>
            <div className="flex flex-wrap gap-2">
              {result.liveTrends.map((t) => (
                <span key={t.title} className="rounded-full bg-secondary px-3 py-1 text-xs">{t.title} <span className="text-muted-foreground">· {t.traffic}</span></span>
              ))}
            </div>
          </section>
        )}
        <Button size="lg" variant="secondary" onClick={() => { setResult(null); setStep(0); }}><ArrowLeft />Start over</Button>
      </main></DevelopingSamBrand>
    );
  }

  const s = steps[step] ?? steps[0];
  if (!s) return null;
  return (
    <DevelopingSamBrand resultsReady={false}><main className="mx-auto max-w-2xl px-5 py-10 min-h-[75vh] flex flex-col">
      <header className="mb-8">
        {step === 0 && (
          <h1 className="mt-6 text-4xl sm:text-6xl font-extrabold leading-[1.02]">Find the niche <span className="text-primary">only you</span> can own.</h1>
        )}
      </header>

      <div className="flex gap-1.5 mb-6">
        {steps.map((_, i) => <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "brand-progress" : "bg-muted"}`} />)}
      </div>

      <section className="flex-1 space-y-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Step {step + 1} of {steps.length}</p>
          <h2 className="text-3xl font-bold mt-1">{s.title}</h2>
          <p className="text-muted-foreground mt-1">{s.hint}</p>
        </div>

        {step === 0 && <ChipPicker options={INTERESTS} value={interests} onChange={setInterests} />}
        {step === 1 && <ChipPicker options={HOBBIES} value={hobbies} onChange={setHobbies} />}
        {step === 2 && (
          <Textarea rows={6} value={background} onChange={(e) => setBackground(e.target.value)}
            placeholder="e.g. I'm a nurse who moved from Lagos to Toronto, I love budget meal prep and I'm learning to code on weekends." />
        )}
        {step === 3 && (
          <div className="space-y-6">
            <div><p className="text-sm font-semibold mb-2">Platforms</p>
              <div className="flex flex-wrap gap-2">{PLATFORMS.map((p) => (
                <Button key={p} variant="outline" type="button" className="chip" data-on={platforms.includes(p)} aria-pressed={platforms.includes(p)}
                  onClick={() => setPlatforms(platforms.includes(p) ? platforms.filter((x) => x !== p) : [...platforms, p])}>{p}</Button>
              ))}</div></div>
            <div><p className="text-sm font-semibold mb-2">Main goal</p>
              <div className="flex flex-wrap gap-2">{GOALS.map((g) => <Button key={g} variant="outline" type="button" className="chip" data-on={goal === g} aria-pressed={goal === g} onClick={() => setGoal(g)}>{g}</Button>)}</div></div>
            <div><p className="text-sm font-semibold mb-2">Trends region</p>
              <div className="flex flex-wrap gap-2">{REGIONS.map(([c, n]) => <Button key={c} variant="outline" type="button" className="chip" data-on={region === c} aria-pressed={region === c} onClick={() => setRegion(c)}>{n}</Button>)}</div></div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-destructive/50 bg-destructive/10 p-3 text-sm">
            <X className="size-4 mt-0.5 text-destructive" />{error}
          </div>
        )}
      </section>

      <footer className="mt-8 flex gap-3 sticky bottom-4">
        {step > 0 && <Button size="lg" variant="secondary" onClick={() => setStep(step - 1)} disabled={loading}><ArrowLeft />Back</Button>}
        {step < steps.length - 1 ? (
          <Button size="lg" className="flex-1" disabled={!s.ok} onClick={() => setStep(step + 1)}>Continue<ArrowRight /></Button>
        ) : (
          <Button size="lg" className="flex-1" disabled={loading} onClick={submit}>
            {loading ? <><Loader2 className="animate-spin" />Analyzing trends…</> : <><Sparkles />Find my niche</>}
          </Button>
        )}
      </footer>
    </main></DevelopingSamBrand>
  );
}
