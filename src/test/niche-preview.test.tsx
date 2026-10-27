import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Sparkles } from "lucide-react";
import { NichePreview, getPreviewIcon } from "@/components/niche-preview";
import { previewSchema, resolvePreview } from "@/lib/report-contract";

afterEach(cleanup);
const valid = { handle: "budget.meals_2", accentHue: 120, icon: "utensils" };
const fallback = { handle: "budget_meal_prep", accentHue: 170, icon: "sparkles" };

describe("preview contract", () => {
  it("preserves valid preview data", () => {
    expect(resolvePreview(valid, "Budget meal prep")).toEqual(valid);
  });
  it.each(["@bad", "BrandName", "ab", "a".repeat(25), "bad handle"])("falls back for invalid handle %s", (handle) => {
    expect(resolvePreview({ ...valid, handle }, "Budget meal prep")).toEqual(fallback);
  });
  it.each([-1, 360, 1.5])("falls back for invalid hue %s", (accentHue) => {
    expect(resolvePreview({ ...valid, accentHue }, "Budget meal prep")).toEqual(fallback);
  });
  it("falls back for an unknown icon", () => {
    expect(resolvePreview({ ...valid, icon: "brand" }, "Budget meal prep")).toEqual(fallback);
  });
  it("falls back for legacy reports and keeps short or non-Latin names valid", () => {
    expect(resolvePreview(undefined, "Budget meal prep")).toEqual(fallback);
    for (const name of ["", "AI", "料理", "Very long niche name that exceeds the handle limit"]) {
      expect(previewSchema.safeParse(resolvePreview(undefined, name)).success).toBe(true);
    }
  });
  it("uses Sparkles for an unknown icon, including inherited property names", () => {
    expect(getPreviewIcon("unknown")).toBe(Sparkles);
    expect(getPreviewIcon("toString")).toBe(Sparkles);
    expect(getPreviewIcon("fish")).not.toBe(Sparkles);
  });
});

describe("NichePreview", () => {
  const props = {
    name: "Budget meal prep", preview: valid, bestPlatforms: ["TikTok", "YouTube"],
    firstVideos: [
      { hook: "Cook three lunches with me", idea: "Make lunch." },
      { hook: "These pantry staples save money", idea: "Show ingredients." },
      { hook: "Freeze dinner for next week", idea: "Pack meals." },
    ], postingPlan: "Post 3 times a week: 2 short videos + 1 carousel",
  };
  it("renders three starter hooks with no image elements", () => {
    const { container } = render(<NichePreview {...props} />);
    for (const video of props.firstVideos) expect(screen.getByText(video.hook)).toBeInTheDocument();
    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(screen.getByRole("img", { name: "Preview of a Budget meal prep channel: 3 starter videos" })).toBeInTheDocument();
    expect(screen.getByText("TikTok")).toBeInTheDocument();
    expect(screen.queryByText("YouTube")).not.toBeInTheDocument();
  });
  it("renders the shared fallback when preview is missing", () => {
    render(<NichePreview {...props} preview={undefined} />);
    expect(screen.getByText("@budget_meal_prep")).toBeInTheDocument();
  });
});