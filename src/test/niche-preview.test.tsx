import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Sparkles } from "lucide-react";
import { NichePreview, getPreviewIcon } from "@/components/niche-preview";
import { previewIcons, previewSchema, resolvePreview } from "@/lib/report-contract";
import { NicheIllustration, previewIconMap } from "@/components/niche-illustration";

afterEach(cleanup);
const valid = { handle: "budget.meals_2", accentHue: 120, primaryIcon: "utensils", secondaryIcon: "piggy-bank" };
const fallback = { handle: "budget_meal_prep", accentHue: 170, primaryIcon: "sparkles", secondaryIcon: "trending-up" };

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
    expect(resolvePreview({ ...valid, primaryIcon: "brand" }, "Budget meal prep")).toEqual({ ...valid, primaryIcon: "sparkles", secondaryIcon: "trending-up" });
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
  it("maps all 62 whitelist entries to named icon components", () => {
    expect(previewIcons).toHaveLength(62);
    expect(Object.keys(previewIconMap).sort()).toEqual([...previewIcons].sort());
    for (const key of previewIcons) {
      expect(getPreviewIcon(key)).toBe(previewIconMap[key]);
      expect(getPreviewIcon(key)).toHaveProperty("$$typeof");
    }
  });
  it("repairs equal icons, including trending-up, while retaining identity", () => {
    expect(resolvePreview({ ...valid, secondaryIcon: "utensils" }, "Meals")).toEqual({ ...valid, secondaryIcon: "trending-up" });
    expect(resolvePreview({ ...valid, primaryIcon: "trending-up", secondaryIcon: "trending-up" }, "Meals")).toEqual({ ...valid, primaryIcon: "trending-up", secondaryIcon: "sparkles" });
  });
  it.each([{ icon: "fish" }, { primaryIcon: "fish" }, { primaryIcon: "fish", secondaryIcon: "unknown" }])("falls back safely for missing or legacy icon pairs %j", (icons) => {
    expect(resolvePreview({ handle: valid.handle, accentHue: valid.accentHue, ...icons }, "Meals")).toEqual({ ...valid, primaryIcon: "sparkles", secondaryIcon: "trending-up" });
  });
});

describe("NicheIllustration", () => {
  it("uses the subject pair without image elements", () => {
    const { container } = render(<NicheIllustration name="Dog-friendly fishing" tagline="Bring your companion along" preview={{ ...valid, primaryIcon: "fish", secondaryIcon: "dog" }} />);
    expect(screen.getByRole("img", { name: "Illustration: fish and dog for Dog-friendly fishing" })).toBeInTheDocument();
    expect(container.querySelectorAll("img")).toHaveLength(0);
  });
  it("renders legacy reports with safe icon defaults", () => {
    render(<NicheIllustration name="Photography" tagline="Capture moments" preview={{ icon: "camera" }} />);
    expect(screen.getByRole("img", { name: "Illustration: sparkles and trending-up for Photography" })).toBeInTheDocument();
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