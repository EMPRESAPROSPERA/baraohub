CREATE OR REPLACE FUNCTION public.log_production_order_action(
  p_production_order_id uuid,
  p_action_type text,
  p_action_description text,
  p_action_details jsonb DEFAULT NULL::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'core', 'mod_production'
AS $function$
DECLARE
  v_company_id UUID;
  v_user_name TEXT;
  v_history_id UUID;
BEGIN
  SELECT hub_company_id INTO v_company_id
  FROM mod_production.orders
  WHERE id = p_production_order_id;

  IF v_company_id IS NULL THEN
    SELECT company_id INTO v_company_id
    FROM mod_production.orders
    WHERE id = p_production_order_id;
  END IF;

  SELECT COALESCE(
    NULLIF(TRIM(CONCAT(COALESCE(p.first_name, ''), ' ', COALESCE(p.last_name, ''))), ''),
    p.email,
    auth.email()
  ) INTO v_user_name
  FROM core.profiles p
  WHERE p.user_id = auth.uid();

  IF v_user_name IS NULL OR TRIM(v_user_name) = '' THEN
    v_user_name := COALESCE(auth.email(), 'Sistema');
  END IF;

  INSERT INTO mod_production.order_history (
    production_order_id,
    company_id,
    action_type,
    action_description,
    action_details,
    performed_by,
    performed_by_name
  ) VALUES (
    p_production_order_id,
    v_company_id,
    p_action_type,
    p_action_description,
    p_action_details,
    auth.uid(),
    v_user_name
  )
  RETURNING id INTO v_history_id;

  RETURN v_history_id;
END;
$function$;