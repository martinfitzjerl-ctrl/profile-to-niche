import { describe, expect, it } from "vitest";
import { PROMPT_VERSION, firstVideosSchema, firstVideosJsonSchema } from "@/lib/report-contract";

const video = { hook: "Make your first budget meal with me", idea: "Cook a quick meal using pantry staples." };
describe("report output contract", () => {
  it("uses version 6 for prompt and result-cache attribution", () => {
    expect(PROMPT_VERSION).toBe(6);
  });
  it("requires exactly three first videos in validation and the AI schema", () => {
    expect(firstVideosSchema.safeParse([video, video, video]).success).toBe(true);
    expect(firstVideosSchema.safeParse([video, video]).success).toBe(false);
    expect(firstVideosSchema.safeParse([video, video, video, video]).success).toBe(false);
    expect(firstVideosJsonSchema.minItems).toBe(3);
    expect(firstVideosJsonSchema.maxItems).toBe(3);
  });
  it("requires a hook under 15 words", () => {
    expect(firstVideosSchema.safeParse(Array(3).fill({ ...video, hook: Array(14).fill("word").join(" ") })).success).toBe(true);
    expect(firstVideosSchema.safeParse(Array(3).fill({ ...video, hook: Array(15).fill("word").join(" ") })).success).toBe(false);
  });
});