
-- ============================================================================
-- MIGRATION: Views Públicas - Módulo PRECIFICAÇÃO / FINANCE (Madeiras)
-- Tabela base: mod_finance.cost_profiles
-- ============================================================================

-- vw_mod_finance_cost_profiles
CREATE OR REPLACE VIEW public.vw_mod_finance_cost_profiles
WITH (security_invoker = on)
AS SELECT * FROM mod_finance.cost_profiles;

-- INSTEAD OF rules para DML

-- INSERT
CREATE OR REPLACE RULE rule_vw_mod_finance_cost_profiles_insert AS
ON INSERT TO public.vw_mod_finance_cost_profiles
DO INSTEAD
INSERT INTO mod_finance.cost_profiles VALUES (NEW.*)
RETURNING *;

-- UPDATE
CREATE OR REPLACE RULE rule_vw_mod_finance_cost_profiles_update AS
ON UPDATE TO public.vw_mod_finance_cost_profiles
DO INSTEAD
UPDATE mod_finance.cost_profiles SET
  product_id = NEW.product_id,
  purchase_unit = NEW.purchase_unit,
  purchase_cost = NEW.purchase_cost,
  freight_cost = NEW.freight_cost,
  loss_percent = NEW.loss_percent,
  logistics_out_cost = NEW.logistics_out_cost,
  tax_out_percent = NEW.tax_out_percent,
  card_fee_percent = NEW.card_fee_percent,
  marketplace_fee_percent = NEW.marketplace_fee_percent,
  commission_percent = NEW.commission_percent,
  channel = NEW.channel,
  hub_company_id = NEW.hub_company_id,
  hub_unit_id = NEW.hub_unit_id,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- DELETE
CREATE OR REPLACE RULE rule_vw_mod_finance_cost_profiles_delete AS
ON DELETE TO public.vw_mod_finance_cost_profiles
DO INSTEAD
DELETE FROM mod_finance.cost_profiles WHERE id = OLD.id
RETURNING *;
