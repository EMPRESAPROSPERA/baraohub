
-- ============================================================================
-- MIGRATION: Views Públicas - Módulo FORNECEDORES / SUPPLY (Madeiras)
-- Tabela base: mod_supply.purchase_orders
-- Nota: vw_mod_supply_fornecedores e vw_mod_supply_pedidos_compra_itens
--       já existem no banco. Apenas vw_mod_supply_pedidos_compra está faltando.
-- ============================================================================

-- vw_mod_supply_pedidos_compra
CREATE OR REPLACE VIEW public.vw_mod_supply_pedidos_compra
WITH (security_invoker = on)
AS SELECT * FROM mod_supply.purchase_orders;

-- INSTEAD OF rules para DML

-- INSERT
CREATE OR REPLACE RULE rule_vw_mod_supply_pedidos_compra_insert AS
ON INSERT TO public.vw_mod_supply_pedidos_compra
DO INSTEAD
INSERT INTO mod_supply.purchase_orders VALUES (NEW.*)
RETURNING *;

-- UPDATE
CREATE OR REPLACE RULE rule_vw_mod_supply_pedidos_compra_update AS
ON UPDATE TO public.vw_mod_supply_pedidos_compra
DO INSTEAD
UPDATE mod_supply.purchase_orders SET
  supplier_id = NEW.supplier_id,
  user_id = NEW.user_id,
  order_number = NEW.order_number,
  total_amount = NEW.total_amount,
  status = NEW.status,
  expected_delivery_date = NEW.expected_delivery_date,
  delivery_date = NEW.delivery_date,
  notes = NEW.notes,
  financial_entry_id = NEW.financial_entry_id,
  hub_company_id = NEW.hub_company_id,
  hub_unit_id = NEW.hub_unit_id,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- DELETE
CREATE OR REPLACE RULE rule_vw_mod_supply_pedidos_compra_delete AS
ON DELETE TO public.vw_mod_supply_pedidos_compra
DO INSTEAD
DELETE FROM mod_supply.purchase_orders WHERE id = OLD.id
RETURNING *;
