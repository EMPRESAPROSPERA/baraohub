-- Migration: Drop Legacy Columns
-- Description: Removes columns that are no longer needed after the data restructuring.

DO $$
BEGIN
    -- 1. Drop legacy_dims
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'legacy_dims') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN legacy_dims;
    END IF;

    -- 2. Drop legacy_specs
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'legacy_specs') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN legacy_specs;
    END IF;

    -- 3. Drop dimensions (intermediate column, now empty/redundant)
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'dimensions') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN dimensions;
    END IF;

    -- Note: We keep 'height' as it's a standard dimension field, even if currently sparsely populated.
END $$;
