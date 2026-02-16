-- Migration: Populate Thickness from Height
-- Description: Moves data from 'height' to 'thickness' for DIMENSIONAL items where thickness is missing.

DO $$
BEGIN
    -- Update thickness using height for DIMENSIONAL items where thickness is NULL and height IS NOT NULL
    
    -- Case 1: Simple copy where height exists and thickness is missing
    UPDATE mod_stock.catalog_items
    SET thickness = height
    WHERE inventory_type = 'DIMENSIONAL' 
      AND thickness IS NULL 
      AND height IS NOT NULL;

    -- Note: We are NOT NULLing height yet, to be safe. We just ensure thickness is populated.
END $$;
