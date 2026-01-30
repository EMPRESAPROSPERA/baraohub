BEGIN;

-- 1. Ensure column exists on the REAL table (mod_stock.catalog_items)
ALTER TABLE mod_stock.catalog_items 
ADD COLUMN IF NOT EXISTS is_wood BOOLEAN DEFAULT false;

COMMENT ON COLUMN mod_stock.catalog_items.is_wood IS 'Indica se o produto é um derivado de madeira (ativa funcionalidades de DOF/processamento)';

-- 2. Update View (force replace to point to the correct table)
CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items WITH (security_invoker = true) AS 
SELECT * FROM mod_stock.catalog_items;

COMMIT;
