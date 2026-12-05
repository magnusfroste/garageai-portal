UPDATE public.curated_models
SET disabled_reason = 'paused'
WHERE enabled = false
  AND disabled_reason IS NULL
  AND garage IS NOT NULL;