-- Story 8.27: Add soft delete to units table for FK safety
-- Prevents "update or delete on table units violates foreign key constraint" errors
-- by allowing logical deletion instead of hard deletion

-- 1. Add soft delete column to units table
ALTER TABLE units
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;

-- 2. Create index for active units queries (performance optimization)
CREATE INDEX IF NOT EXISTS idx_units_active_code
ON units(code)
WHERE is_deleted = false;

-- 3. Add comment documenting FK constraints
COMMENT ON TABLE units IS 'Units of measurement. SOFT DELETE supported via is_deleted column.
FK References FROM this table:
  - unit_conversions (from_unit, to_unit) - CASCADE behavior recommended
  - catalog_dimension_schema_allowed_units (unit_code)
  - catalog_item_units (unit_id)
  - catalog_items (sales_unit_id, stock_unit_id)
  - mod_stock_category_allowed_units (unit_code)

Deletion strategy:
  1. Check for active references before deletion
  2. If references exist, return 409 Conflict error
  3. If no references, mark as_deleted=true (soft delete preferred)
  4. Hard delete only if explicitly confirmed by admin';

COMMENT ON COLUMN units.is_deleted IS 'Soft delete flag. true = logically deleted, false = active. Queries should filter WHERE is_deleted = false';

-- 4. Summary
-- ✅ is_deleted column added to units
-- ✅ Performance index created for active units
-- ✅ FK constraints documented
-- ✅ Safe deletion pattern established
