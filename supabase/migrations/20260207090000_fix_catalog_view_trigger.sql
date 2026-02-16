-- Migration: Fix Catalog View Trigger
-- Description: Adds an INSTEAD OF UPDATE trigger to public.vw_mod_stock_catalog_items
--              to allow frontend updates to flow to mod_stock.catalog_items.

BEGIN;

-- 1. Create the Trigger Function
CREATE OR REPLACE FUNCTION mod_stock.fn_update_catalog_items_view()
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
        commercial_unit = NEW.commercial_unit,
        purchase_unit = NEW.purchase_unit,
        conversion_factor = NEW.conversion_factor,
        net_weight = NEW.net_weight,
        gross_weight = NEW.gross_weight,
        supplier_code = NEW.supplier_code,
        is_active = NEW.is_active,
        sale_price = NEW.sale_price,
        cost_price = NEW.cost_price,
        planing_surcharge_percent = NEW.planing_surcharge_percent,
        species_id = NEW.species_id,
        min_stock = NEW.min_stock,
        is_wood = NEW.is_wood,
        uom_code = NEW.uom_code,
        stock_quantity = NEW.stock_quantity, -- Permits manual adjustment if necessary
        updated_at = NOW()
    WHERE id = OLD.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Create the Trigger
DROP TRIGGER IF EXISTS tr_update_catalog_items_view ON public.vw_mod_stock_catalog_items;

CREATE TRIGGER tr_update_catalog_items_view
    INSTEAD OF UPDATE ON public.vw_mod_stock_catalog_items
    FOR EACH ROW
    EXECUTE FUNCTION mod_stock.fn_update_catalog_items_view();

COMMIT;
