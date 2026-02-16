-- Migração para remover a coluna legada de tags após normalização
-- 1. Remover a coluna tags (String[]) que agora é redundante
ALTER TABLE mod_stock.catalog_items DROP COLUMN IF EXISTS tags;

-- 2. Atualizar a view vw_mod_stock_catalog_items para refletir a mudança (se aplicável)
-- Nota: Como corrigimos o ProductsService para carregar tags via Join, 
-- a view não precisa mais dessa coluna.
