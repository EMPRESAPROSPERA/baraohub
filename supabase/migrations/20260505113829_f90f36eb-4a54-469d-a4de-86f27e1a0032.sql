
CREATE OR REPLACE FUNCTION public.core_handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $function$
BEGIN
  INSERT INTO core.profiles (
    user_id, email, role, status, is_active,
    can_access_crm, can_import_leads, can_see_all_deals, can_access_proposals,
    can_mass_whatsapp, can_mass_email, can_see_financial, can_create_campaigns,
    can_create_copy, can_design_creatives, can_manage_traffic, can_see_reports
  ) VALUES (
    NEW.id, NEW.email, 'user', 'pending', true,
    false, false, false, false,
    false, false, false, false,
    false, false, false, false
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'core_handle_new_user failed: %', SQLERRM;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $function$
BEGIN
  INSERT INTO core.profiles (user_id, email, first_name, role, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'name', NEW.email),
    'user',
    'pending'
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'handle_new_user failed: %', SQLERRM;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sync_user_company_from_metadata()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $function$
DECLARE
  v_company_id UUID;
BEGIN
  v_company_id := NULLIF(NEW.raw_user_meta_data->>'company_id','')::UUID;

  IF v_company_id IS NULL THEN
    SELECT id INTO v_company_id
    FROM core.core_companies
    WHERE status = 'active'
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_company_id IS NOT NULL THEN
    INSERT INTO core.core_user_companies (user_id, company_id, is_default)
    VALUES (NEW.id, v_company_id, true)
    ON CONFLICT (user_id, company_id) DO NOTHING;
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'sync_user_company_from_metadata failed: %', SQLERRM;
  RETURN NEW;
END;
$function$;

NOTIFY pgrst, 'reload schema';
