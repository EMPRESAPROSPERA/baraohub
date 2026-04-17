
-- Recriar triggers INSTEAD OF na view vw_mod_stock_catalog_items
-- Perdidos após migrations subsequentes que recriaram a view.

CREATE OR REPLACE FUNCTION public.fn_vw_mod_stock_catalog_items_insert()
RETURNS TRIGGER AS $$
DECLARE
    v_id uuid;
    v_created timestamptz;
    v_updated timestamptz;
BEGIN
    INSERT INTO mod_stock.catalog_items (
        hub_company_id, sku, name, description,
        height, width, length, thickness,
        inventory_type, uom, commercial_unit, supplier_code,
        is_active, sale_price, cost_price, planing_surcharge_percent,
        species_id, min_stock, is_wood, uom_code,
        dof_required, ncm, is_finished_product, stock_quantity,
        base_material_id
    ) VALUES (
        NEW.hub_company_id, NEW.sku, NEW.name, NEW.description,
        NEW.height, NEW.width, NEW.length, NEW.thickness,
        NEW.inventory_type, NEW.uom, NEW.commercial_unit, NEW.supplier_code,
        COALESCE(NEW.is_active, true), NEW.sale_price, NEW.cost_price, COALESCE(NEW.planing_surcharge_percent, 0),
        NEW.species_id, NEW.min_stock, COALESCE(NEW.is_wood, false), NEW.uom_code,
        COALESCE(NEW.dof_required, false), NEW.ncm, COALESCE(NEW.is_finished_product, false), COALESCE(NEW.stock_quantity, 0),
        NEW.base_material_id
    ) RETURNING id, created_at, updated_at INTO v_id, v_created, v_updated;

    -- Vincular categoria via category_allowed_materials se a tabela existir
    IF NEW.category_id IS NOT NULL THEN
        BEGIN
            INSERT INTO mod_stock.category_allowed_materials (category_id, base_material_id, hub_company_id)
            SELECT NEW.category_id, v_id, NEW.hub_company_id
            WHERE NOT EXISTS (
                SELECT 1 FROM mod_stock.category_allowed_materials
                WHERE category_id = NEW.category_id AND base_material_id = v_id
            );
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END IF;

    NEW.id := v_id;
    NEW.created_at := v_created;
    NEW.updated_at := v_updated;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, mod_stock;

CREATE OR REPLACE FUNCTION public.fn_vw_mod_stock_catalog_items_update()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE mod_stock.catalog_items SET
        sku = NEW.sku, name = NEW.name, description = NEW.description,
        height = NEW.height, width = NEW.width, length = NEW.length, thickness = NEW.thickness,
        inventory_type = NEW.inventory_type, uom = NEW.uom, commercial_unit = NEW.commercial_unit,
        supplier_code = NEW.supplier_code, is_active = NEW.is_active,
        sale_price = NEW.sale_price, cost_price = NEW.cost_price,
        planing_surcharge_percent = NEW.planing_surcharge_percent,
        species_id = NEW.species_id, min_stock = NEW.min_stock,
        is_wood = NEW.is_wood, uom_code = NEW.uom_code,
        dof_required = NEW.dof_required, ncm = NEW.ncm,
        is_finished_product = NEW.is_finished_product,
        stock_quantity = NEW.stock_quantity,
        base_material_id = NEW.base_material_id,
        updated_at = NOW()
    WHERE id = OLD.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, mod_stock;

CREATE OR REPLACE FUNCTION public.fn_vw_mod_stock_catalog_items_delete()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM mod_stock.catalog_items WHERE id = OLD.id;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, mod_stock;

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
