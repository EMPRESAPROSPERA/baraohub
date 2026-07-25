-- Móveis-only database boundary guard.
-- Direct DML through the legacy step view must not add work after an OS has
-- reached a terminal state. The existing RPC already has this guard; this
-- trigger closes the bypass at the base table.

CREATE OR REPLACE FUNCTION mod_production.prevent_moveis_terminal_order_step_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'pg_catalog', 'mod_production'
AS $function$
DECLARE
  v_moveis_company_id CONSTANT uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
  v_order_status text;
BEGIN
  IF new.hub_company_id IS DISTINCT FROM v_moveis_company_id THEN
    RETURN new;
  END IF;

  SELECT o.status
    INTO v_order_status
    FROM mod_production.orders o
   WHERE o.id = new.production_order_id
     AND o.hub_company_id = new.hub_company_id
   FOR KEY SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'OS Móveis inexistente ou de outra empresa';
  END IF;

  IF v_order_status IN ('cancelada', 'concluida', 'finalizado') THEN
    RAISE EXCEPTION
      'Não é permitido adicionar etapa em OS Móveis finalizada ou cancelada. Reabra a OS pelo fluxo de revisão.';
  END IF;

  RETURN new;
END;
$function$;

DROP TRIGGER IF EXISTS trg_prevent_moveis_terminal_order_step_insert
  ON mod_production.order_steps;

CREATE TRIGGER trg_prevent_moveis_terminal_order_step_insert
BEFORE INSERT ON mod_production.order_steps
FOR EACH ROW
EXECUTE FUNCTION mod_production.prevent_moveis_terminal_order_step_insert();
