import { z } from "zod";

export const PROMPT_VERSION = 7;
export const previewIcons = ["camera", "aperture", "video", "film", "clapperboard", "mic", "headphones", "music", "guitar", "palette", "brush", "pen-tool", "book-open", "graduation-cap", "brain", "laptop", "code", "cpu", "smartphone", "gamepad", "dumbbell", "bike", "footprints", "trophy", "heart-pulse", "apple", "salad", "chef-hat", "utensils", "coffee", "cake", "fish", "dog", "cat", "paw-print", "leaf", "flower", "trees", "mountain", "tent", "plane", "map-pin", "globe", "car", "wrench", "hammer", "home", "sofa", "baby", "shirt", "scissors", "gem", "sparkles", "wallet", "piggy-bank", "trending-up", "briefcase", "megaphone", "church", "sun", "waves", "anchor"] as const;
const previewIdentitySchema = z.object({
  handle: z.string().min(3).max(24).regex(/^[a-z0-9._]+$/),
  accentHue: z.number().int().min(0).max(359),
});
export const previewSchema = z.object({
  handle: z.string().min(3).max(24).regex(/^[a-z0-9._]+$/),
  accentHue: z.number().int().min(0).max(359),
  primaryIcon: z.enum(previewIcons),
  secondaryIcon: z.enum(previewIcons),
}).strict().transform((data) => ({
  ...data,
  secondaryIcon: data.primaryIcon === data.secondaryIcon
    ? (data.primaryIcon === "trending-up" ? "sparkles" : "trending-up")
    : data.secondaryIcon,
}));
export type NichePreviewData = z.infer<typeof previewSchema>;
export function resolvePreview(value: unknown, nicheName: string): NichePreviewData {
  const parsed = previewSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  const slug = nicheName.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 24);
  const identity = previewIdentitySchema.safeParse(value);
  return { ...(identity.success ? identity.data : { handle: slug.length >= 3 ? slug : (slug + "_channel").slice(0, 24), accentHue: 170 }), primaryIcon: "sparkles", secondaryIcon: "trending-up" };
}
export const previewJsonSchema = {
  type: "object", additionalProperties: false,
  required: ["handle", "accentHue", "primaryIcon", "secondaryIcon"],
  properties: {
    handle: { type: "string", minLength: 3, maxLength: 24, pattern: "^[a-z0-9._]+$" },
    accentHue: { type: "integer", minimum: 0, maximum: 359 },
    primaryIcon: { type: "string", enum: [...previewIcons] },
    secondaryIcon: { type: "string", enum: [...previewIcons] },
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