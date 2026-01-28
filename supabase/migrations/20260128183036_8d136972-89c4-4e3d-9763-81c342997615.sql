-- Fix: Add INSTEAD OF rules for vw_mod_rh_historico_funcionario to enable INSERT/UPDATE/DELETE
-- Root cause: View has no rules, so INSERT does nothing

DROP RULE IF EXISTS vw_mod_rh_historico_funcionario_insert ON public.vw_mod_rh_historico_funcionario;
DROP RULE IF EXISTS vw_mod_rh_historico_funcionario_update ON public.vw_mod_rh_historico_funcionario;
DROP RULE IF EXISTS vw_mod_rh_historico_funcionario_delete ON public.vw_mod_rh_historico_funcionario;

CREATE RULE vw_mod_rh_historico_funcionario_insert AS
ON INSERT TO public.vw_mod_rh_historico_funcionario
DO INSTEAD
  INSERT INTO mod_rh.employee_history (
    id,
    employee_id,
    company_id,
    entry_type,
    title,
    description,
    severity,
    event_date,
    attachments,
    metadata,
    created_by,
    created_at,
    updated_at
  )
  VALUES (
    COALESCE(NEW.id, gen_random_uuid()),
    NEW.employee_id,
    NEW.company_id,
    NEW.entry_type,
    NEW.title,
    NEW.description,
    NEW.severity,
    NEW.event_date,
    COALESCE(NEW.attachments, '[]'::jsonb),
    NEW.metadata,
    COALESCE(NEW.created_by, auth.uid()),
    COALESCE(NEW.created_at, now()),
    now()
  )
  RETURNING *;

CREATE RULE vw_mod_rh_historico_funcionario_update AS
ON UPDATE TO public.vw_mod_rh_historico_funcionario
DO INSTEAD
  UPDATE mod_rh.employee_history
  SET
    entry_type = NEW.entry_type,
    title = NEW.title,
    description = NEW.description,
    severity = NEW.severity,
    event_date = NEW.event_date,
    attachments = NEW.attachments,
    metadata = NEW.metadata,
    updated_at = now()
  WHERE employee_history.id = OLD.id
  RETURNING *;

CREATE RULE vw_mod_rh_historico_funcionario_delete AS
ON DELETE TO public.vw_mod_rh_historico_funcionario
DO INSTEAD
  DELETE FROM mod_rh.employee_history
  WHERE employee_history.id = OLD.id
  RETURNING *;