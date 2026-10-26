import { z } from "zod";

export const PROMPT_VERSION = 5;
export const firstVideosSchema = z.array(z.object({
  hook: z.string().trim().min(1).refine((value) => value.split(/\s+/).length < 15, "Hooks must be under 15 words."),
  idea: z.string().trim().min(1),
}).strict()).length(3);
export const postingPlanSchema = z.string().trim().min(1);

export const firstVideosJsonSchema = {
  type: "array", minItems: 3, maxItems: 3,
  items: {
    type: "object", additionalProperties: false,
    required: ["hook", "idea"],
    properties: { hook: { type: "string" }, idea: { type: "string" } },
  },
};