ALTER TABLE public.curated_models DROP CONSTRAINT IF EXISTS curated_models_disabled_reason_check;
ALTER TABLE public.curated_models ADD CONSTRAINT curated_models_disabled_reason_check
  CHECK (disabled_reason IS NULL OR disabled_reason = ANY (ARRAY['admin'::text, 'failed_test'::text, 'paused'::text, 'not_offered'::text, 'not_routed'::text]));

-- Latest conclusive acceptance test per garage model, plus tool support from the latest passing test.
CREATE OR REPLACE FUNCTION public.garage_latest_tests(p_garage_ids uuid[])
RETURNS TABLE (garage_id uuid, model text, passed boolean, tested_at timestamptz, supports_tools boolean)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT l.garage_id, l.model, l.passed, l.tested_at,
    (SELECT p.supports_tools FROM public.garage_model_tests p
      WHERE p.garage_id = l.garage_id AND p.model = l.model AND p.passed AND NOT p.inconclusive AND p.supports_tools IS NOT NULL
      ORDER BY p.tested_at DESC LIMIT 1) AS supports_tools
  FROM (
    SELECT DISTINCT ON (t.garage_id, t.model) t.garage_id, t.model, t.passed, t.tested_at
    FROM public.garage_model_tests t
    WHERE t.garage_id = ANY (p_garage_ids) AND NOT t.inconclusive
    ORDER BY t.garage_id, t.model, t.tested_at DESC
  ) l;
$$;
REVOKE ALL ON FUNCTION public.garage_latest_tests(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.garage_latest_tests(uuid[]) TO service_role;