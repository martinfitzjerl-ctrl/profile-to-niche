import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { ratingInputSchema, ratingLimitReached, RATING_LIMIT_MESSAGE } from "./rating.validation";
import { PROMPT_VERSION } from "./report-contract";

export const submitRating = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ratingInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const { data: report, error: lookupError } = await admin.from("niche_cache")
      .select("result").eq("cache_key", data.cacheKey).maybeSingle();
    if (lookupError) throw new Error("We couldn't check this report. Please try again.");
    if (!report) throw new Error("This report is no longer available. Please rate a current report.");
    const result = report.result;
    if (!result || typeof result !== "object" || Array.isArray(result) || result['promptVersion'] !== PROMPT_VERSION)
      throw new Error("This report is no longer available. Please rate a current report.");

    const ip = getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim()
      || getRequestHeader("cf-connecting-ip")?.trim() || "unknown";
    const hour = new Date();
    hour.setUTCMinutes(0, 0, 0);
    // Atomic increment avoids concurrent requests bypassing the ten-submission limit.
    const { data: count, error: limitError } = await admin.rpc("consume_rating_submission", {
      p_key: `rating:${ip}`, p_window: hour.toISOString(),
    });
    if (limitError) throw new Error("We couldn't save your rating. Please try again.");
    if (ratingLimitReached(count)) throw new Error(RATING_LIMIT_MESSAGE);

    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + data.cacheKey));
    const raterHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const { error } = await admin.from("report_ratings").upsert({
      cache_key: data.cacheKey, prompt_version: result['promptVersion'],
      rater_hash: raterHash, ...data.ratings, comment: data.comment || null,
    }, { onConflict: "cache_key,rater_hash" });
    if (error) throw new Error("We couldn't save your rating. Please try again.");
    return { success: true };
  });