import { z } from "zod";

export const PROMPT_VERSION = 6;
export const previewIcons = ["fish", "dumbbell", "utensils", "camera", "gamepad", "palette", "music", "book", "dog", "plane", "wallet", "sparkles", "leaf", "car", "baby", "laptop", "shirt", "hammer", "heart", "mic"] as const;
export const previewSchema = z.object({
  handle: z.string().min(3).max(24).regex(/^[a-z0-9._]+$/),
  accentHue: z.number().int().min(0).max(359),
  icon: z.enum(previewIcons),
}).strict();
export type NichePreviewData = z.infer<typeof previewSchema>;
export function resolvePreview(value: unknown, nicheName: string): NichePreviewData {
  const parsed = previewSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  const slug = nicheName.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 24);
  return { handle: slug.length >= 3 ? slug : (slug + "_channel").slice(0, 24), accentHue: 170, icon: "sparkles" };
}
export const previewJsonSchema = {
  type: "object", additionalProperties: false,
  required: ["handle", "accentHue", "icon"],
  properties: {
    handle: { type: "string", minLength: 3, maxLength: 24, pattern: "^[a-z0-9._]+$" },
    accentHue: { type: "integer", minimum: 0, maximum: 359 },
    icon: { type: "string", enum: [...previewIcons] },
  },
};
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