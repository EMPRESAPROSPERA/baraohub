-- Centraliza a liberação de acesso em Configurações e impõe troca no primeiro acesso.
-- Não armazena senha: o hash permanece exclusivamente no Supabase Auth.

BEGIN;

CREATE OR REPLACE VIEW public.vw_core_profiles
WITH (security_invoker = true)
AS
SELECT
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  approved_by,
  approved_at,
  rejection_reason,
  role,
  can_access_crm,
  can_import_leads,
  can_see_all_deals,
  can_access_proposals,
  can_mass_whatsapp,
  can_mass_email,
  can_see_financial,
  can_create_campaigns,
  can_create_copy,
  can_design_creatives,
  can_manage_traffic,
  can_see_reports,
  created_at,
  updated_at,
  role_id,
  hub_company_id,
  profile_type,
  must_change_password
FROM core.profiles;

DROP FUNCTION IF EXISTS public.get_my_profile_status();

CREATE FUNCTION public.get_my_profile_status()
RETURNS TABLE(status text, role text, must_change_password boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT p.status::text, p.role::text, COALESCE(p.must_change_password, false)
  FROM core.profiles p
  WHERE p.user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.complete_my_password_change()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
DECLARE
  changed integer;
BEGIN
  UPDATE core.profiles
  SET must_change_password = false,
      updated_at = now()
  WHERE user_id = auth.uid()
    AND status = 'approved'
    AND is_active = true;

  GET DIAGNOSTICS changed = ROW_COUNT;
  RETURN changed = 1;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_my_password_change() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_my_password_change() TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_my_password_change() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_my_profile_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_profile_status() TO service_role;

COMMIT;
