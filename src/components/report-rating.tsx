import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Star, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { submitRating } from "@/lib/rating.functions";
import { RATING_CRITERIA, ratingInputSchema, type RatingCriterion } from "@/lib/rating.validation";

export function ReportRating({ cacheKey }: { cacheKey: string }) {
  const submit = useServerFn(submitRating);
  const [ratings, setRatings] = useState<Partial<Record<RatingCriterion, number>>>({});
  const [comment, setComment] = useState("");
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const complete = RATING_CRITERIA.every(({ key }) => ratings[key] !== undefined);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const validated = ratingInputSchema.safeParse({ cacheKey, ratings, comment });
    if (!validated.success) { setError("Please rate all seven criteria from 1 to 5."); return; }
    setPending(true); setError(null); setSaved(false);
    try {
      await submit({ data: validated.data });
      setSaved(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "We couldn't save your rating. Please try again.");
    } finally { setPending(false); }
  }

  return (
    <section className="rounded-lg border bg-card p-5" aria-labelledby="rating-heading">
      <h2 id="rating-heading" className="text-xl font-bold mb-4">Rate this report</h2>
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="divide-y divide-border">
          {RATING_CRITERIA.map(({ key, label, helper }) => (
            <div key={key} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3">
              <div className="min-w-0"><p className="text-sm font-semibold">{label}</p><p className="text-sm text-muted-foreground">{helper}</p></div>
              <div role="group" aria-label={label} className="flex shrink-0">
                {[1, 2, 3, 4, 5].map((value) => (
                  <Button key={value} type="button" variant="ghost" size="icon"
                    className={`size-11 ${value <= (ratings[key] ?? 0) ? "text-primary" : "text-muted-foreground"}`}
                    aria-label={`${label}: ${value} of 5 stars`} aria-pressed={ratings[key] === value}
                    disabled={pending} onClick={() => { setRatings((current) => ({ ...current, [key]: value })); setSaved(false); }}>
                    <Star className="size-5" fill={value <= (ratings[key] ?? 0) ? "currentColor" : "none"} />
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <label htmlFor="rating-comment" className="text-sm font-semibold">Comment <span className="text-muted-foreground font-normal">(optional)</span></label>
          <Textarea id="rating-comment" placeholder="What would make this more useful?" rows={3} maxLength={500}
            value={comment} disabled={pending} onChange={(event) => { setComment(event.target.value); setSaved(false); }} />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {saved && <p role="status" className="text-sm text-primary">Thanks — your rating helps improve NicheFinder.</p>}
        <Button type="submit" disabled={!complete || pending}>{pending && <Loader2 className="animate-spin" />}{saved ? "Update rating" : "Submit rating"}</Button>
      </form>
    </section>
  );
}