ALTER TABLE public.curated_models DROP CONSTRAINT IF EXISTS curated_models_disabled_reason_check;
ALTER TABLE public.curated_models ADD CONSTRAINT curated_models_disabled_reason_check CHECK (disabled_reason IS NULL OR disabled_reason IN ('admin', 'failed_test', 'paused', 'not_offered'));
UPDATE public.curated_models SET disabled_reason = 'not_offered' WHERE disabled_reason = 'admin' AND id IN (
'city-garaget__moonshotai-kimi-k3.1-pro__pool',
'city-garaget__moonshotai-kimi-k3.1-pro__dedicated',
'city-garaget__z-ai-glm-5.3__pool',
'city-garaget__z-ai-glm-5.3__dedicated',
'city-garaget__deepseek-deepseek-v4.1-flash__pool',
'city-garaget__deepseek-deepseek-v4.1-flash__dedicated',
'city-garaget__qwen-qwen4-max__pool'
);