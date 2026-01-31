-- Migration to add dimension_schema to categories table
-- This allows defining specific dimension labeling and ordering logic per category

ALTER TABLE categories 
ADD COLUMN IF NOT EXISTS dimension_schema text DEFAULT 'general';

-- Add a check constraint to ensure valid values
ALTER TABLE categories 
ADD CONSTRAINT check_dimension_schema 
CHECK (dimension_schema IN ('general', 'furniture', 'openings', 'timber'));

COMMENT ON COLUMN categories.dimension_schema IS 'Defines input labels and order: general (CxLxA), furniture (LxAxP), openings (AxL), timber (Bitola x Comp)';
