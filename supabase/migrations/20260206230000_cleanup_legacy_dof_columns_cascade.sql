-- Migration: Cleanup Legacy DOF Columns (with Dependencies)
-- Description: Removes redundant DOF columns from catalog_items, handling dependencies via CASCADE safely by recreating views.

BEGIN;

-- 1. Drop Dependent Views First
DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items_writable CASCADE; -- In case it still lingers

-- 2. Remove redundant columns from mod_stock.catalog_items
ALTER TABLE mod_stock.catalog_items
DROP COLUMN IF EXISTS dof_lote_id CASCADE,
DROP COLUMN IF EXISTS dof_number CASCADE,
DROP COLUMN IF EXISTS dof_color_tag CASCADE;

-- 3. Recreate the Standard View (vw_mod_stock_catalog_items)
-- Now without the legacy columns.
CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items WITH (security_invoker = true) AS
SELECT 
    ci.*,
    sc.popular_name as species_popular_name,
    sc.scientific_name as species_scientific_name
FROM mod_stock.catalog_items ci
LEFT JOIN mod_stock.species_catalog sc ON ci.species_id = sc.id;

-- 4. Recreate the Updatable Trigger for the View
CREATE OR REPLACE FUNCTION fn_vw_mod_stock_catalog_items_upd()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE mod_stock.catalog_items
    SET 
        name = COALESCE(NEW.name, name),
        sku = COALESCE(NEW.sku, sku),
        stock_quantity = COALESCE(NEW.stock_quantity, stock_quantity),
        is_active = COALESCE(NEW.is_active, is_active),
        updated_at = now()
    WHERE id = OLD.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_vw_mod_stock_catalog_items_upd
INSTEAD OF UPDATE ON public.vw_mod_stock_catalog_items
FOR EACH ROW EXECUTE FUNCTION fn_vw_mod_stock_catalog_items_upd();

-- 5. Recreate the Insert Trigger
CREATE OR REPLACE FUNCTION fn_vw_mod_stock_catalog_items_ins()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO mod_stock.catalog_items (
        id, hub_company_id, name, sku, stock_quantity, is_active
    ) VALUES (
        NEW.id, NEW.hub_company_id, NEW.name, NEW.sku, NEW.stock_quantity, NEW.is_active
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_vw_mod_stock_catalog_items_ins
INSTEAD OF INSERT ON public.vw_mod_stock_catalog_items
FOR EACH ROW EXECUTE FUNCTION fn_vw_mod_stock_catalog_items_ins();

GRANT ALL ON public.vw_mod_stock_catalog_items TO authenticated;

COMMIT;
