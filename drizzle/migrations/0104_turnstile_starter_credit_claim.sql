ALTER TABLE public.profiles ADD COLUMN starter_credit_claimed_at timestamptz NULL;
UPDATE public.profiles SET starter_credit_claimed_at = created_at WHERE starting_credit_usd > 0;
REVOKE UPDATE ON public.profiles FROM anon, authenticated;
REVOKE UPDATE (starting_credit_usd, starter_credit_claimed_at) ON public.profiles FROM anon, authenticated;
GRANT UPDATE (starting_credit_usd, starter_credit_claimed_at) ON public.profiles TO service_role;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE user_count int; requested_intent text; starting numeric; accepted boolean;
BEGIN
 accepted := NEW.raw_user_meta_data->>'account_terms_accepted' = 'true' AND NEW.raw_user_meta_data->>'account_terms_version' = public.account_terms_version();
 IF coalesce(NEW.raw_app_meta_data->>'provider', 'email') = 'email' AND accepted IS NOT TRUE THEN RAISE EXCEPTION 'Please accept the Terms and Privacy policy'; END IF;
 requested_intent := NEW.raw_user_meta_data->>'signup_intent';
 IF requested_intent NOT IN ('buyer', 'operator') THEN requested_intent := NULL; END IF;
 starting := 0;
 INSERT INTO public.profiles (id, email, full_name, signup_intent, starting_credit_usd, terms_version, terms_accepted_at)
 VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), requested_intent, starting, CASE WHEN accepted THEN public.account_terms_version() END, CASE WHEN accepted THEN now() END);
 SELECT COUNT(*) INTO user_count FROM auth.users;
 IF user_count = 1 THEN INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT (user_id, role) DO NOTHING; END IF;
 RETURN NEW;
END $function$;

CREATE TABLE public.starter_credit_attempts (
 user_id uuid PRIMARY KEY,
 attempted_at timestamptz[] NOT NULL DEFAULT '{}'
);
GRANT ALL ON public.starter_credit_attempts TO service_role;
ALTER TABLE public.starter_credit_attempts ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.starter_credit_attempt(p_user_id uuid) RETURNS boolean
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE recent timestamptz[];
BEGIN
 INSERT INTO public.starter_credit_attempts (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
 SELECT coalesce(array_agg(t), '{}'::timestamptz[]) INTO recent
 FROM unnest((SELECT attempted_at FROM public.starter_credit_attempts WHERE user_id = p_user_id FOR UPDATE)) AS t
 WHERE t > now() - interval '1 hour';
 IF cardinality(recent) >= 5 THEN RETURN false; END IF;
 UPDATE public.starter_credit_attempts SET attempted_at = array_append(recent, now()) WHERE user_id = p_user_id;
 RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.starter_credit_attempt(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.starter_credit_attempt(uuid) TO service_role;

CREATE FUNCTION public.claim_starter_credit(p_user_id uuid) RETURNS SETOF public.profiles
LANGUAGE sql SET search_path = public AS $$
 UPDATE public.profiles
 SET starting_credit_usd = greatest(coalesce((SELECT nullif(value #>> '{}', '')::numeric FROM public.admin_settings WHERE key = 'default_user_budget_usd'), 0), 0),
     starter_credit_claimed_at = now()
 WHERE id = p_user_id AND starter_credit_claimed_at IS NULL
 RETURNING *;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_starter_credit(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_starter_credit(uuid) TO service_role;