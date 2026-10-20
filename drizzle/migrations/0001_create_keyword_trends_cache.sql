CREATE TABLE public.keyword_trends (
  keyword text NOT NULL,
  geo text NOT NULL,
  series jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (keyword, geo)
);
GRANT ALL ON public.keyword_trends TO service_role;
ALTER TABLE public.keyword_trends ENABLE ROW LEVEL SECURITY;