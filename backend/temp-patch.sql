ALTER TABLE core.units ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;
CREATE INDEX IF NOT EXISTS idx_units_active_code ON core.units(code) WHERE is_deleted = false;
