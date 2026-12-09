CREATE TABLE public.starter_credit_refusals (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL,
  reason text NOT NULL CHECK (reason IN ('amount_zero', 'email_unconfirmed', 'no_domain', 'disposable_domain', 'blocked_domain', 'blocked_mx', 'ip_claimed_24h', 'turnstile_failed', 'rate_limited')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON TABLE public.starter_credit_refusals TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.starter_credit_refusals_id_seq TO service_role;
REVOKE ALL ON TABLE public.starter_credit_refusals FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.starter_credit_refusals_id_seq FROM anon, authenticated;
ALTER TABLE public.starter_credit_refusals ENABLE ROW LEVEL SECURITY;
CREATE INDEX starter_credit_refusals_created_at_idx ON public.starter_credit_refusals (created_at);