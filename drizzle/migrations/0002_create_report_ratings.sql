CREATE TABLE public.report_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key text NOT NULL,
  prompt_version int NOT NULL,
  rater_hash text NOT NULL,
  accuracy smallint NOT NULL CHECK (accuracy BETWEEN 1 AND 5),
  clarity smallint NOT NULL CHECK (clarity BETWEEN 1 AND 5),
  completeness smallint NOT NULL CHECK (completeness BETWEEN 1 AND 5),
  relevance smallint NOT NULL CHECK (relevance BETWEEN 1 AND 5),
  tone smallint NOT NULL CHECK (tone BETWEEN 1 AND 5),
  organization smallint NOT NULL CHECK (organization BETWEEN 1 AND 5),
  actionability smallint NOT NULL CHECK (actionability BETWEEN 1 AND 5),
  comment text CHECK (char_length(comment) <= 500),
  created_at timestamptz DEFAULT now(),
  UNIQUE (cache_key, rater_hash)
);
GRANT ALL ON public.report_ratings TO service_role;
ALTER TABLE public.report_ratings ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.consume_rating_submission(p_key text, p_window timestamptz)
RETURNS integer
LANGUAGE sql
SET search_path = public
AS $$
  INSERT INTO public.rate_limits (ip, window_start, count)
  VALUES (p_key, p_window, 1)
  ON CONFLICT (ip, window_start) DO UPDATE
    SET count = public.rate_limits.count + 1
    WHERE public.rate_limits.count < 10
  RETURNING count;
$$;
REVOKE ALL ON FUNCTION public.consume_rating_submission(text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rating_submission(text, timestamptz) TO service_role;