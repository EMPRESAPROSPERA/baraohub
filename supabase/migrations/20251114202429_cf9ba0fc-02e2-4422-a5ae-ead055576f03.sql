-- Adicionar campos de preço na tabela mod_erp_stock_dof_lotes
ALTER TABLE mod_erp_stock_dof_lotes
ADD COLUMN unit_price DECIMAL(10,2),
ADD COLUMN total_price DECIMAL(10,2);

COMMENT ON COLUMN mod_erp_stock_dof_lotes.unit_price IS 'Preço unitário do lote DOF';
COMMENT ON COLUMN mod_erp_stock_dof_lotes.total_price IS 'Preço total do lote DOF';