
-- ============================================================================
-- MIGRATION: Views Públicas - Módulo PRODUÇÃO (Madeiras)
-- Tabelas base: mod_production.orders, order_history, order_steps,
--               quality_control, step_templates, pause_reasons, pauses
-- ============================================================================

-- 1. vw_mod_production_orders
CREATE OR REPLACE VIEW public.vw_mod_production_orders
WITH (security_invoker = on)
AS SELECT * FROM mod_production.orders;

-- 2. vw_mod_production_order_history
CREATE OR REPLACE VIEW public.vw_mod_production_order_history
WITH (security_invoker = on)
AS SELECT * FROM mod_production.order_history;

-- 3. vw_mod_production_order_steps
CREATE OR REPLACE VIEW public.vw_mod_production_order_steps
WITH (security_invoker = on)
AS SELECT * FROM mod_production.order_steps;

-- 4. vw_mod_production_quality_control
CREATE OR REPLACE VIEW public.vw_mod_production_quality_control
WITH (security_invoker = on)
AS SELECT * FROM mod_production.quality_control;

-- 5. vw_mod_production_step_templates
CREATE OR REPLACE VIEW public.vw_mod_production_step_templates
WITH (security_invoker = on)
AS SELECT * FROM mod_production.step_templates;

-- 6. vw_mod_production_pause_reasons
CREATE OR REPLACE VIEW public.vw_mod_production_pause_reasons
WITH (security_invoker = on)
AS SELECT * FROM mod_production.pause_reasons;

-- 7. vw_mod_production_pauses (complementar, usada internamente)
CREATE OR REPLACE VIEW public.vw_mod_production_pauses
WITH (security_invoker = on)
AS SELECT * FROM mod_production.pauses;

-- INSTEAD OF rules para DML via PostgREST

-- orders INSERT
CREATE OR REPLACE RULE rule_vw_mod_production_orders_insert AS
ON INSERT TO public.vw_mod_production_orders
DO INSTEAD
INSERT INTO mod_production.orders VALUES (NEW.*)
RETURNING *;

-- orders UPDATE
CREATE OR REPLACE RULE rule_vw_mod_production_orders_update AS
ON UPDATE TO public.vw_mod_production_orders
DO INSTEAD
UPDATE mod_production.orders SET
  order_id = NEW.order_id,
  product_name = NEW.product_name,
  quantity = NEW.quantity,
  status = NEW.status,
  start_date = NEW.start_date,
  expected_finish_date = NEW.expected_finish_date,
  finish_date = NEW.finish_date,
  quality_notes = NEW.quality_notes,
  issue_notes = NEW.issue_notes,
  assigned_operator = NEW.assigned_operator,
  execution_process = NEW.execution_process,
  customer_id = NEW.customer_id,
  payment_terms = NEW.payment_terms,
  production_started_at = NEW.production_started_at,
  production_paused_at = NEW.production_paused_at,
  production_finished_at = NEW.production_finished_at,
  total_pause_time_minutes = NEW.total_pause_time_minutes,
  hub_company_id = NEW.hub_company_id,
  hub_unit_id = NEW.hub_unit_id,
  mod_quote_id = NEW.mod_quote_id,
  mod_customer_id = NEW.mod_customer_id,
  dof_lote_id = NEW.dof_lote_id,
  dof_number = NEW.dof_number,
  dof_color_tag = NEW.dof_color_tag,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- orders DELETE
CREATE OR REPLACE RULE rule_vw_mod_production_orders_delete AS
ON DELETE TO public.vw_mod_production_orders
DO INSTEAD
DELETE FROM mod_production.orders WHERE id = OLD.id
RETURNING *;

-- order_steps INSERT
CREATE OR REPLACE RULE rule_vw_mod_production_order_steps_insert AS
ON INSERT TO public.vw_mod_production_order_steps
DO INSTEAD
INSERT INTO mod_production.order_steps VALUES (NEW.*)
RETURNING *;

-- order_steps UPDATE
CREATE OR REPLACE RULE rule_vw_mod_production_order_steps_update AS
ON UPDATE TO public.vw_mod_production_order_steps
DO INSTEAD
UPDATE mod_production.order_steps SET
  step_name = NEW.step_name,
  step_description = NEW.step_description,
  vendor_observation = NEW.vendor_observation,
  executor_observation = NEW.executor_observation,
  is_completed = NEW.is_completed,
  completed_at = NEW.completed_at,
  completed_by = NEW.completed_by,
  step_order = NEW.step_order,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- quality_control INSERT
CREATE OR REPLACE RULE rule_vw_mod_production_quality_control_insert AS
ON INSERT TO public.vw_mod_production_quality_control
DO INSTEAD
INSERT INTO mod_production.quality_control VALUES (NEW.*)
RETURNING *;

-- quality_control UPDATE
CREATE OR REPLACE RULE rule_vw_mod_production_quality_control_update AS
ON UPDATE TO public.vw_mod_production_quality_control
DO INSTEAD
UPDATE mod_production.quality_control SET
  inspector_id = NEW.inspector_id,
  status = NEW.status,
  inspection_notes = NEW.inspection_notes,
  issues_found = NEW.issues_found,
  resolution_notes = NEW.resolution_notes,
  inspected_at = NEW.inspected_at,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- step_templates INSERT
CREATE OR REPLACE RULE rule_vw_mod_production_step_templates_insert AS
ON INSERT TO public.vw_mod_production_step_templates
DO INSTEAD
INSERT INTO mod_production.step_templates VALUES (NEW.*)
RETURNING *;

-- step_templates UPDATE
CREATE OR REPLACE RULE rule_vw_mod_production_step_templates_update AS
ON UPDATE TO public.vw_mod_production_step_templates
DO INSTEAD
UPDATE mod_production.step_templates SET
  step_name = NEW.step_name,
  step_description = NEW.step_description,
  usage_count = NEW.usage_count,
  is_default = NEW.is_default,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- order_history INSERT (append-only)
CREATE OR REPLACE RULE rule_vw_mod_production_order_history_insert AS
ON INSERT TO public.vw_mod_production_order_history
DO INSTEAD
INSERT INTO mod_production.order_history VALUES (NEW.*)
RETURNING *;

-- pause_reasons INSERT
CREATE OR REPLACE RULE rule_vw_mod_production_pause_reasons_insert AS
ON INSERT TO public.vw_mod_production_pause_reasons
DO INSTEAD
INSERT INTO mod_production.pause_reasons VALUES (NEW.*)
RETURNING *;

-- pauses INSERT
CREATE OR REPLACE RULE rule_vw_mod_production_pauses_insert AS
ON INSERT TO public.vw_mod_production_pauses
DO INSTEAD
INSERT INTO mod_production.pauses VALUES (NEW.*)
RETURNING *;

-- pauses UPDATE
CREATE OR REPLACE RULE rule_vw_mod_production_pauses_update AS
ON UPDATE TO public.vw_mod_production_pauses
DO INSTEAD
UPDATE mod_production.pauses SET
  resumed_at = NEW.resumed_at,
  pause_duration_minutes = NEW.pause_duration_minutes
WHERE id = OLD.id
RETURNING *;
