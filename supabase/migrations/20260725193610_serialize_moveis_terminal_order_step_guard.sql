-- Tighten the Móveis-only terminal step guard installed in 20260725191030.
-- A row lock serializes an insert with a concurrent terminal status update.

CREATE OR REPLACE FUNCTION mod_production.prevent_moveis_terminal_order_step_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'pg_catalog', 'mod_production'
AS $function$
DECLARE
  v_moveis_company_id CONSTANT uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
  v_order_company_id uuid;
  v_order_status text;
BEGIN
  -- This hotfix deliberately leaves Madeiras' legacy write path unchanged.
  IF new.hub_company_id IS DISTINCT FROM v_moveis_company_id THEN
    RETURN new;
  END IF;

  -- Lock the parent row so terminalization and step insertion cannot pass each
  -- other concurrently. Query by the parent id first, then verify tenancy.
  SELECT o.hub_company_id, o.status
    INTO v_order_company_id, v_order_status
    FROM mod_production.orders o
   WHERE o.id = new.production_order_id
   FOR UPDATE;

  IF NOT FOUND OR v_order_company_id IS DISTINCT FROM new.hub_company_id THEN
    RAISE EXCEPTION 'OS Móveis inexistente ou de outra empresa';
  END IF;

  IF v_order_status IN ('cancelada', 'concluida', 'finalizado') THEN
    RAISE EXCEPTION
      'Não é permitido adicionar etapa em OS Móveis finalizada ou cancelada. Reabra a OS pelo fluxo de revisão.';
  END IF;

  RETURN new;
END;
$function$;
