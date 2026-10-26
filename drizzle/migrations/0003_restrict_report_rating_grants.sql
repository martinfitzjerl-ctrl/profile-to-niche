REVOKE ALL ON TABLE public.report_ratings FROM anon, authenticated;
GRANT ALL ON TABLE public.report_ratings TO service_role;