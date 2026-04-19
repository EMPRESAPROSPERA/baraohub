CREATE OR REPLACE FUNCTION public.log_production_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_production
AS $function$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO mod_production.order_history (
      production_order_id,
      hub_company_id,
      action_type,
      action_description,
      action_details,
      performed_by
    ) VALUES (
      NEW.id,
      NEW.hub_company_id,
      'status_change',
      'Status alterado de ' || COALESCE(OLD.status, 'NULL') || ' para ' || COALESCE(NEW.status, 'NULL'),
      jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status),
      auth.uid()
    );
  END IF;
  RETURN NEW;
END;
$function$;