-- Add species_id to product_variations
ALTER TABLE mod_stock.product_variations 
ADD COLUMN IF NOT EXISTS species_id UUID REFERENCES mod_stock.species(id);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_product_variations_species ON mod_stock.product_variations(species_id);

-- Update unique constraint to include species?
-- Previous constraint: UNIQUE (product_id, width, thickness)
-- New logic: You can have 2.5x15 of Cambará AND 2.5x15 of Garapeira.
-- So we must drop the old unique constraint and add a new one including species_id (handling nulls if we allow generic).
-- For now, let's assume species_id can be NULL (generic) or Specific.
-- If column is added, existing rows have NULL species_id.

ALTER TABLE mod_stock.product_variations DROP CONSTRAINT IF EXISTS unique_product_dimensions;

-- We need a unique constraint that treats NULL as distinct if we want to allow (2.5x15 NULL) and (2.5x15 Cambara).
-- PostgreSQL UNIQUE constraints allow multiple NULLs, which is not what we want if we want only ONE "generic" 2.5x15.
-- But usually unique constraint is fine.
-- Let's create a unique index instead which gives us more control, or just use UNIQUE(product_id, width, thickness, species_id).
-- Note: In standard SQL, UNIQUE(a, b, null) != UNIQUE(a, b, null).
-- Supabase/Postgres 15 treats NULLs as distinct by default.
-- So multiple rows with same dimensions and NULL species would be allowed.
-- To prevent duplicate "Generic" variations, we need generated column or specific index. i.e. CREATE UNIQUE INDEX ... COALESCE(species_id, '0000...').
-- Or simply simplified: Let's simpler.
-- We will add species_id.

CREATE UNIQUE INDEX unique_product_dimensions_species 
ON mod_stock.product_variations (product_id, width, thickness, COALESCE(species_id, '00000000-0000-0000-0000-000000000000'));
