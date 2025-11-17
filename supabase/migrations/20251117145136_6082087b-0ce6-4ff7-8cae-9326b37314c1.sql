-- Adicionar novos campos à tabela mod_erp_stock_dof_lotes
ALTER TABLE mod_erp_stock_dof_lotes
ADD COLUMN IF NOT EXISTS scientific_name TEXT,
ADD COLUMN IF NOT EXISTS associated_product_type TEXT;

-- Adicionar comentários explicativos
COMMENT ON COLUMN mod_erp_stock_dof_lotes.scientific_name IS 'Nome científico da espécie de madeira';
COMMENT ON COLUMN mod_erp_stock_dof_lotes.associated_product_type IS 'Tipo de produto associado (ex: Prancha, Viga, Deck, etc)';