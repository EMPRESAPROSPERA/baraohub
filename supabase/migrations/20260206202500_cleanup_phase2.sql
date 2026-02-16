-- Migration: Cleanup Mod Stock Phase 2
-- Description:
-- 1. Drops 'mod_stock.dof_saidas' (redundant with dof_items logic). Uses CASCADE to drop dependent views.
-- 2. Renames 'mod_stock.stock_balances' to 'legacy_stock_balances' to indicate deprecation.

BEGIN;

-- 1. Drop redundante table (with cascade for views)
DROP TABLE IF EXISTS mod_stock.dof_saidas CASCADE;

-- 2. Rename legacy table
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'mod_stock' AND table_name = 'stock_balances') THEN
    ALTER TABLE mod_stock.stock_balances RENAME TO legacy_stock_balances;
  END IF;
END $$;

COMMIT;
