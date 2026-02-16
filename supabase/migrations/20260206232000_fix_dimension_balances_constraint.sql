-- Migration: Fix Dimension Balances Constraints
-- Description: Updates product_dimension_balances to support (length, width, thickness) uniqueness, 
-- replacing the legacy (length) only constraint. Also enforces NOT NULL on dimensions.

BEGIN;

-- 1. Sanitize Data: Set NULL dimensions to 0
UPDATE mod_stock.product_dimension_balances
SET width = 0 WHERE width IS NULL;

UPDATE mod_stock.product_dimension_balances
SET thickness = 0 WHERE thickness IS NULL;

-- 2. Enforce NOT NULL and Default 0
ALTER TABLE mod_stock.product_dimension_balances
ALTER COLUMN width SET DEFAULT 0,
ALTER COLUMN width SET NOT NULL,
ALTER COLUMN thickness SET DEFAULT 0,
ALTER COLUMN thickness SET NOT NULL;

-- 3. Drop Legacy Constraint (Uniqueness on length only)
ALTER TABLE mod_stock.product_dimension_balances
DROP CONSTRAINT IF EXISTS mod_estoque_produto_comprimento_product_length_key;

-- 4. Add New Unique Constraint (composite dimensions)
-- Using a unique index is better for performance and correctness
CREATE UNIQUE INDEX IF NOT EXISTS idx_product_dimension_balances_unique 
ON mod_stock.product_dimension_balances (product_id, length, width, thickness);

-- Alternatively add CONSTRAINT
ALTER TABLE mod_stock.product_dimension_balances
ADD CONSTRAINT mod_estoque_produto_comprimento_unique_dimensions
UNIQUE USING INDEX idx_product_dimension_balances_unique;

COMMIT;
