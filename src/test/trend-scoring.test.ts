import { describe, expect, it } from "vitest";

import { computeRealTrend } from "@/lib/niche.functions";

// 70 weekly points: slice(-65,-52) lands on indices 5-17 (prior year) and
// slice(-13) on indices 57-69 (last 13 weeks), so those two windows carry the values.
function weekly(prior: number, last: number): number[] {
  const series = new Array(70).fill(prior);
  for (let i = 5; i <= 17; i++) series[i] = prior;
  for (let i = 57; i <= 69; i++) series[i] = last;
  return series;
}

describe("computeRealTrend", () => {
  it("calls a keyword under the volume floor unmeasurable instead of reporting growth", () => {
    const trend = computeRealTrend(weekly(3, 4));
    expect(trend.lowVolume).toBe(true);
    expect(trend.growthPct).toBe(0);
    expect(trend.trendDirection).toBe("steady");
  });

  it("marks a keyword with real volume as measurable", () => {
    const trend = computeRealTrend(weekly(40, 60));
    expect(trend.lowVolume).toBe(false);
    expect(trend.growthPct).toBe(50);
    expect(trend.trendDirection).toBe("rising");
  });

  it("holds the prior-year average at 5 so a near-zero base cannot inflate growth", () => {
    const trend = computeRealTrend(weekly(0.5, 20));
    // (20 - 0.5) / max(0.5, 5) * 100 = 390, clamped to the +300 ceiling.
    expect(trend.growthPct).toBe(300);
    expect(trend.trendDirection).toBe("rising");
  });

  it("clamps a collapse at -95 and feeds the clamped value into the demand score", () => {
    const trend = computeRealTrend(weekly(50, 0.2));
    expect(trend.growthPct).toBe(-95);
    expect(trend.trendDirection).toBe("cooling");
    expect(trend.trendScore).toBe(1);
  });

  it("leaves a within-band reading alone", () => {
    const trend = computeRealTrend(weekly(50, 52));
    expect(trend.growthPct).toBe(4);
    expect(trend.trendDirection).toBe("steady");
    expect(trend.lowVolume).toBe(false);
  });
});
