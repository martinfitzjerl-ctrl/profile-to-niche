CREATE TABLE public.niche_cache (
  cache_key text PRIMARY KEY,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.niche_cache TO service_role;
ALTER TABLE public.niche_cache ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.trends_cache (
  geo text PRIMARY KEY,
  trends jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.trends_cache TO service_role;
ALTER TABLE public.trends_cache ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.rate_limits (
  ip text NOT NULL,
  window_start timestamptz NOT NULL,
  count int NOT NULL DEFAULT 0,
  PRIMARY KEY (ip, window_start)
);
GRANT ALL ON public.rate_limits TO service_role;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;