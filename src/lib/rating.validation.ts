import { z } from "zod";

export const RATING_CRITERIA = [
  { key: "accuracy", label: "Accuracy", helper: "Do the trend numbers and facts look right?" },
  { key: "clarity", label: "Clarity", helper: "Was everything easy to understand?" },
  { key: "completeness", label: "Completeness", helper: "Did you get everything you need to decide?" },
  { key: "relevance", label: "Relevance", helper: "Do these niches fit you?" },
  { key: "tone", label: "Tone", helper: "Did it feel encouraging and honest?" },
  { key: "organization", label: "Organization", helper: "Was the report easy to scan?" },
  { key: "actionability", label: "Actionability", helper: "Do you know what to post first?" },
] as const;

const score = z.number().int().min(1).max(5);
export const ratingInputSchema = z.object({
  cacheKey: z.string().regex(/^[a-fA-F0-9]{64}$/).transform((value) => value.toLowerCase()),
  ratings: z.object({
    accuracy: score, clarity: score, completeness: score, relevance: score,
    tone: score, organization: score, actionability: score,
  }).strict(),
  comment: z.string().trim().transform((value) => value.slice(0, 500)).optional(),
}).strict();
export type RatingInput = z.infer<typeof ratingInputSchema>;
export type RatingCriterion = keyof RatingInput["ratings"];
export const RATING_HOURLY_LIMIT = 10;
export const RATING_LIMIT_MESSAGE = "You've sent several ratings — please try again in an hour.";
export function ratingLimitReached(count: number | null): boolean {
  return count === null || count > RATING_HOURLY_LIMIT;
}