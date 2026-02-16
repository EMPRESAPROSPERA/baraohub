-- Migration: Add Inventory Type and Thickness columns
-- Description: Adds necessary columns for the data cleanup/restructuring.

DO $$
BEGIN
    -- 1. Add inventory_type (using text for flexibility, effectively an enum)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'inventory_type') THEN
        ALTER TABLE mod_stock.catalog_items ADD COLUMN inventory_type text;
        -- Default to 'UNITARY' if is_wood is false, 'DIMENSIONAL' if true? 
        -- Actually, le'ts leave null and let the data fix script populate it correctly.
    END IF;

    -- 2. Add uom (Unit of Measure)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'uom') THEN
        ALTER TABLE mod_stock.catalog_items ADD COLUMN uom text;
    END IF;

    -- 3. Add thickness (specific for wood/dimensional items in MM)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'thickness') THEN
        ALTER TABLE mod_stock.catalog_items ADD COLUMN thickness numeric;
    END IF;

END $$;
