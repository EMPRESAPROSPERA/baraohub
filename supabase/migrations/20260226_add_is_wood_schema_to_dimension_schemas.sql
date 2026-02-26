-- Migration: Add is_wood_schema to catalog_dimension_schemas
-- Story 1.11: Category First — derive is_wood from schema instead of material
-- Created: 2026-02-26

-- T1.1: Add column is_wood_schema to catalog_dimension_schemas
ALTER TABLE mod_stock.catalog_dimension_schemas
  ADD COLUMN IF NOT EXISTS is_wood_schema BOOLEAN NOT NULL DEFAULT false;

-- T1.2: Update schemas de madeira existentes with is_wood_schema = true
-- Pattern: Match common wood-related schema names
UPDATE mod_stock.catalog_dimension_schemas
SET is_wood_schema = true
WHERE is_active = true
  AND hub_company_id IS NOT NULL
  AND (
    LOWER(name) ILIKE '%madeira%'
    OR LOWER(name) ILIKE '%mdf%'
    OR LOWER(name) ILIKE '%compensado%'
    OR LOWER(name) ILIKE '%pinus%'
    OR LOWER(name) ILIKE '%eucalipto%'
    OR LOWER(name) ILIKE '%timber%'
    OR LOWER(name) ILIKE '%wood%'
    OR LOWER(name) ILIKE '%serraria%'
    OR LOWER(name) ILIKE '%serraria%'
  );

-- T1.3: Update view to include is_wood_schema
-- First, drop the old view
DROP VIEW IF EXISTS mod_stock.vw_mod_stock_catalog_dimension_schemas CASCADE;

-- Recreate the view with is_wood_schema
CREATE VIEW mod_stock.vw_mod_stock_catalog_dimension_schemas AS
SELECT
  id,
  hub_company_id,
  name,
  label_width,
  label_height,
  label_length,
  order_sequence,
  is_active,
  created_at,
  updated_at,
  shape_id,
  default_stock_strategy,
  default_stock_schema_id,
  default_stock_uom_code,
  default_logistics_profile,
  is_wood_schema
FROM mod_stock.catalog_dimension_schemas;

-- Make the view updatable
ALTER VIEW mod_stock.vw_mod_stock_catalog_dimension_schemas OWNER TO postgres;

-- Enable RLS on the view (inherited from base table)
-- Note: RLS policies apply to the underlying table automatically

-- T1.4: Verify migration is additive
-- This migration only:
-- - Adds a new column with DEFAULT false (non-breaking)
-- - Updates existing rows where appropriate
-- - Updates the view (non-breaking, view is already used)
-- No columns are dropped or modified
