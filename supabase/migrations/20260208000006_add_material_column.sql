-- Add material column
ALTER TABLE mod_stock.catalog_items 
ADD COLUMN IF NOT EXISTS material TEXT;

-- Populate material column
UPDATE mod_stock.catalog_items
SET material = CASE 
    WHEN is_wood = true THEN 'Madeira'
    ELSE 'Outros'
END
WHERE material IS NULL;

-- Create index for material filtering
CREATE INDEX IF NOT EXISTS idx_stock_items_material ON mod_stock.catalog_items(material);
