-- Migration: Reset Stock History
-- Description: Truncates stock movements and dimension balances, and resets product stock quantities to ZERO.
--              Also clears DOF data to ensure consistency.

BEGIN;

-- 1. Truncate Dependent Tables (Movements, Balances, DOF items/loads)
-- Using CASCADE to clean up any other dependencies
TRUNCATE TABLE mod_stock.stock_movements CASCADE;
TRUNCATE TABLE mod_stock.product_dimension_balances CASCADE;
TRUNCATE TABLE mod_stock.dof_items CASCADE;
TRUNCATE TABLE mod_stock.dof_lotes CASCADE;
TRUNCATE TABLE mod_stock.dof_files CASCADE;
TRUNCATE TABLE mod_stock.dof_saidas CASCADE;

-- 2. Reset Product Stock Quantities
UPDATE mod_stock.catalog_items
SET stock_quantity = 0;

COMMIT;
