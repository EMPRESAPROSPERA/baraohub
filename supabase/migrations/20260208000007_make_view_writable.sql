-- Migration: Make Catalog View Writable
-- Description: Adds INSTEAD OF triggers to vw_mod_stock_catalog_items to allow generic CRUD operations.

-- 1. Insert Trigger Function
CREATE OR REPLACE FUNCTION public.fn_vw_mod_stock_catalog_items_insert()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO mod_stock.catalog_items (
        hub_company_id,
        sku,
        name,
        description,
        height,
        width,
        length,
        thickness,
        inventory_type,
        uom,
        commercial_unit,
        supplier_code,
        is_active,
        sale_price,
        cost_price,
        planing_surcharge_percent,
        species_id,
        min_stock,
        is_wood,
        uom_code,
        dof_required,
        ncm,
        is_finished_product,
        stock_quantity
    ) VALUES (
        NEW.hub_company_id,
        NEW.sku,
        NEW.name,
        NEW.description,
        NEW.height,
        NEW.width,
        NEW.length,
        NEW.thickness,
        NEW.inventory_type,
        NEW.uom,
        NEW.commercial_unit,
        NEW.supplier_code,
        NEW.is_active,
        NEW.sale_price,
        NEW.cost_price,
        NEW.planing_surcharge_percent,
        NEW.species_id,
        NEW.min_stock,
        NEW.is_wood,
        NEW.uom_code,
        NEW.dof_required,
        NEW.ncm,
        NEW.is_finished_product,
        NEW.stock_quantity
    ) RETURNING id, created_at, updated_at INTO NEW.id, NEW.created_at, NEW.updated_at;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Update Trigger Function
CREATE OR REPLACE FUNCTION public.fn_vw_mod_stock_catalog_items_update()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE mod_stock.catalog_items
    SET
        sku = NEW.sku,
        name = NEW.name,
        description = NEW.description,
        height = NEW.height,
        width = NEW.width,
        length = NEW.length,
        thickness = NEW.thickness,
        inventory_type = NEW.inventory_type,
        uom = NEW.uom,
        commercial_unit = NEW.commercial_unit,
        supplier_code = NEW.supplier_code,
        is_active = NEW.is_active,
        sale_price = NEW.sale_price,
        cost_price = NEW.cost_price,
        planing_surcharge_percent = NEW.planing_surcharge_percent,
        species_id = NEW.species_id,
        min_stock = NEW.min_stock,
        is_wood = NEW.is_wood,
        uom_code = NEW.uom_code,
        dof_required = NEW.dof_required,
        ncm = NEW.ncm,
        is_finished_product = NEW.is_finished_product,
        stock_quantity = NEW.stock_quantity,
        updated_at = NOW()
    WHERE id = OLD.id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Delete Trigger Function
CREATE OR REPLACE FUNCTION public.fn_vw_mod_stock_catalog_items_delete()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM mod_stock.catalog_items
    WHERE id = OLD.id;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- 4. Create Triggers
DROP TRIGGER IF EXISTS tr_vw_mod_stock_catalog_items_insert ON public.vw_mod_stock_catalog_items;
CREATE TRIGGER tr_vw_mod_stock_catalog_items_insert
    INSTEAD OF INSERT ON public.vw_mod_stock_catalog_items
    FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_stock_catalog_items_insert();

DROP TRIGGER IF EXISTS tr_vw_mod_stock_catalog_items_update ON public.vw_mod_stock_catalog_items;
CREATE TRIGGER tr_vw_mod_stock_catalog_items_update
    INSTEAD OF UPDATE ON public.vw_mod_stock_catalog_items
    FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_stock_catalog_items_update();

DROP TRIGGER IF EXISTS tr_vw_mod_stock_catalog_items_delete ON public.vw_mod_stock_catalog_items;
CREATE TRIGGER tr_vw_mod_stock_catalog_items_delete
    INSTEAD OF DELETE ON public.vw_mod_stock_catalog_items
    FOR EACH ROW EXECUTE FUNCTION public.fn_vw_mod_stock_catalog_items_delete();
