ALTER TABLE mod_stock.catalog_dimension_shapes
ADD COLUMN IF NOT EXISTS description_width text,
ADD COLUMN IF NOT EXISTS description_height text,
ADD COLUMN IF NOT EXISTS description_length text;
