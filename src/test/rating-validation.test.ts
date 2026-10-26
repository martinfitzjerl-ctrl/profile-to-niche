import { describe, expect, it } from "vitest";
import { ratingInputSchema, ratingLimitReached } from "@/lib/rating.validation";

const valid = {
  cacheKey: "a".repeat(64),
  ratings: { accuracy: 1, clarity: 2, completeness: 3, relevance: 4, tone: 5, organization: 4, actionability: 3 },
};

describe("report rating validation", () => {
  it("accepts seven integer ratings from 1 through 5", () => {
    expect(ratingInputSchema.parse(valid)).toEqual(valid);
  });
  it.each(Object.keys(valid.ratings))("rejects 0, 6, and fractional values for %s", (criterion) => {
    for (const value of [0, 6, 2.5]) {
      expect(ratingInputSchema.safeParse({ ...valid, ratings: { ...valid.ratings, [criterion]: value } }).success).toBe(false);
    }
  });
  it.each(Object.keys(valid.ratings))("requires %s", (criterion) => {
    const ratings: Record<string, number> = { ...valid.ratings };
    delete ratings[criterion];
    expect(ratingInputSchema.safeParse({ ...valid, ratings }).success).toBe(false);
  });
  it.each(["", "a".repeat(63), "a".repeat(65), "g".repeat(64)])("rejects invalid cache keys", (cacheKey) => {
    expect(ratingInputSchema.safeParse({ ...valid, cacheKey }).success).toBe(false);
  });
  it("trims comments and limits them to 500 characters", () => {
    expect(ratingInputSchema.parse({ ...valid, comment: "  useful  " }).comment).toBe("useful");
    expect(ratingInputSchema.parse({ ...valid, comment: "x".repeat(501) }).comment).toBe("x".repeat(500));
  });
  it("accepts the tenth submission and blocks exhausted or exceeded limits", () => {
    expect(ratingLimitReached(10)).toBe(false);
    expect(ratingLimitReached(11)).toBe(true);
    expect(ratingLimitReached(null)).toBe(true);
  });
});