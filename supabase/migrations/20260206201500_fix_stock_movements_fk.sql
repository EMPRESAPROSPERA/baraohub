-- Migration: Fix Stock Movements FK
-- Description: Redirects the 'dof_carga_id' foreign key to the new 'mod_stock.dof_items' table.

BEGIN;

-- 1. Drop the legacy Foreign Key pointing to 'legacy_mod_erp_stock_dof_cargas'
ALTER TABLE mod_stock.stock_movements
DROP CONSTRAINT IF EXISTS fk_mod_estoque_produto_movimentacoes_dof_carga;

-- 2. Add new Foreign Key pointing to 'mod_stock.dof_items'
-- Using 'ON DELETE SET NULL' to preserve movement history even if the items are deleted,
-- though typically they should be deleted together. 
ALTER TABLE mod_stock.stock_movements
ADD CONSTRAINT stock_movements_dof_carga_id_fkey
FOREIGN KEY (dof_carga_id)
REFERENCES mod_stock.dof_items(id)
ON DELETE SET NULL;

COMMIT;
