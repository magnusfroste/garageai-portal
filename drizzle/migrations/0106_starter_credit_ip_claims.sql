CREATE TABLE public.starter_credit_ip_claims (
  ip_hash text NOT NULL,
  user_id uuid NOT NULL,
  claimed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX starter_credit_ip_claims_ip_hash_claimed_at_idx
  ON public.starter_credit_ip_claims (ip_hash, claimed_at);

GRANT ALL ON public.starter_credit_ip_claims TO service_role;

ALTER TABLE public.starter_credit_ip_claims ENABLE ROW LEVEL SECURITY;