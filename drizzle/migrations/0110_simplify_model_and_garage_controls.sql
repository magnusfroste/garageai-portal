UPDATE public.garage_models SET offered = false, paused_at = NULL, updated_at = now() WHERE paused_at IS NOT NULL;
UPDATE public.garages SET disabled = false, paused_by_admin = true, paused_at = coalesce(paused_at, now()), paused_reason = coalesce(nullif(paused_reason, ''), 'Blocked by admin'), status = CASE WHEN status = 'disabled' THEN 'pending' ELSE status END, updated_at = now() WHERE disabled = true;
COMMENT ON COLUMN public.garage_models.paused_at IS 'DEPRECATED UI control: legacy pauses are not for sale (offered=false); retained for backend compatibility.';
COMMENT ON COLUMN public.garages.disabled IS 'DEPRECATED UI control: use paused_by_admin with paused_at and paused_reason for private-safe admin blocks; retained for legacy readers.';
CREATE OR REPLACE FUNCTION public.set_catalogue_model_block(_id text, _blocked boolean) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target public.curated_models; base_id text; changed integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'; END IF;
  IF _blocked IS NULL THEN RAISE EXCEPTION 'Block value is required'; END IF;
  SELECT * INTO target FROM public.curated_models WHERE id = _id;
  IF target.id IS NULL OR target.garage IS NULL OR target.garage_tier NOT IN ('pool', 'dedicated') OR target.id !~ '__(pool|dedicated)$' THEN RAISE EXCEPTION 'Garage model not found'; END IF;
  base_id := regexp_replace(target.id, '__(pool|dedicated)$', '');
  UPDATE public.curated_models SET enabled = false, disabled_reason = CASE WHEN _blocked THEN 'admin' ELSE 'paused' END, updated_at = now()
  WHERE garage = target.garage AND id IN (base_id || '__pool', base_id || '__dedicated') AND garage_tier IN ('pool', 'dedicated') AND (_blocked OR disabled_reason = 'admin');
  GET DIAGNOSTICS changed = ROW_COUNT;
  RETURN changed;
END $$;
REVOKE ALL ON FUNCTION public.set_catalogue_model_block(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_catalogue_model_block(text, boolean) TO authenticated, service_role;