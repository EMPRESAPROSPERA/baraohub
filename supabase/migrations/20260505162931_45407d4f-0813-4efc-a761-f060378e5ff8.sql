
-- 1. Coluna para etapas padrão de produção em produtos sob encomenda
ALTER TABLE mod_stock.catalog_items
  ADD COLUMN IF NOT EXISTS default_step_template_ids uuid[] DEFAULT NULL;

-- 2. Coluna para marcar item da OS aguardando compra
ALTER TABLE mod_production.order_items
  ADD COLUMN IF NOT EXISTS pending_purchase boolean NOT NULL DEFAULT false;

-- 3. Atualizar a view pública para refletir a nova coluna em order_items
DROP VIEW IF EXISTS public.vw_mod_production_order_items CASCADE;

CREATE VIEW public.vw_mod_production_order_items AS
SELECT
  id,
  production_order_id,
  hub_company_id,
  product_name,
  product_sku,
  quantity,
  unit_price,
  description,
  notes,
  pending_purchase,
  created_at,
  updated_at
FROM mod_production.order_items;

-- INSTEAD OF rules para INSERT/UPDATE/DELETE
CREATE OR REPLACE RULE vw_mod_production_order_items_insert AS
ON INSERT TO public.vw_mod_production_order_items
DO INSTEAD
INSERT INTO mod_production.order_items (
  id, production_order_id, hub_company_id, product_name, product_sku,
  quantity, unit_price, description, notes, pending_purchase
) VALUES (
  COALESCE(NEW.id, gen_random_uuid()),
  NEW.production_order_id,
  NEW.hub_company_id,
  NEW.product_name,
  NEW.product_sku,
  NEW.quantity,
  NEW.unit_price,
  NEW.description,
  NEW.notes,
  COALESCE(NEW.pending_purchase, false)
)
RETURNING
  id, production_order_id, hub_company_id, product_name, product_sku,
  quantity, unit_price, description, notes, pending_purchase,
  created_at, updated_at;

CREATE OR REPLACE RULE vw_mod_production_order_items_update AS
ON UPDATE TO public.vw_mod_production_order_items
DO INSTEAD
UPDATE mod_production.order_items SET
  product_name = NEW.product_name,
  product_sku = NEW.product_sku,
  quantity = NEW.quantity,
  unit_price = NEW.unit_price,
  description = NEW.description,
  notes = NEW.notes,
  pending_purchase = NEW.pending_purchase,
  updated_at = now()
WHERE id = OLD.id
RETURNING
  id, production_order_id, hub_company_id, product_name, product_sku,
  quantity, unit_price, description, notes, pending_purchase,
  created_at, updated_at;

CREATE OR REPLACE RULE vw_mod_production_order_items_delete AS
ON DELETE TO public.vw_mod_production_order_items
DO INSTEAD
DELETE FROM mod_production.order_items WHERE id = OLD.id;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_production_order_items TO authenticated;

-- 4. Atualizar view de catalog_items se exposta — caso exista vw para catalog
-- (não recriamos aqui pois a aplicação já lê catalog_items via repository com colunas variáveis)
