-- Migration: Restore Missing Stock Columns
-- Description: Adds missing columns to mod_stock tables to support legacy frontend logic without breaking the new architecture.

BEGIN;

-- 1. Restore legacy tracking columns in mod_stock.catalog_items
-- These are used by the frontend to display current stock and last DOF info.
-- While not the gold standard source of truth, they are required for current UI compatibility.
ALTER TABLE mod_stock.catalog_items
ADD COLUMN IF NOT EXISTS stock_quantity numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS dof_lote_id uuid,
ADD COLUMN IF NOT EXISTS dof_number text,
ADD COLUMN IF NOT EXISTS dof_color_tag text;

-- Add index for dof_lote_id if meaningful
CREATE INDEX IF NOT EXISTS idx_catalog_items_dof_lote_id ON mod_stock.catalog_items(dof_lote_id);

-- 2. Add audit column to mod_stock.stock_movements
-- Frontend sends 'created_by', so we persist it for traceability.
ALTER TABLE mod_stock.stock_movements
ADD COLUMN IF NOT EXISTS created_by uuid;

-- 3. Refresh the writable views to include these new columns
DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items_writable;
CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items_writable WITH (security_invoker = true) AS
SELECT * FROM mod_stock.catalog_items;
GRANT ALL ON public.vw_mod_stock_catalog_items_writable TO authenticated;

DROP VIEW IF EXISTS public.vw_mod_stock_movements;
CREATE OR REPLACE VIEW public.vw_mod_stock_movements WITH (security_invoker = true) AS
SELECT * FROM mod_stock.stock_movements;
GRANT ALL ON public.vw_mod_stock_movements TO authenticated;

COMMIT;
