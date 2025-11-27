-- ============================================================================
-- MIGRAÇÃO: Associar produtos com wood_essence para madeira_id
-- Migra produtos que ainda usam o campo legado wood_essence para usar
-- a nova estrutura com madeira_id (FK para mod_estoque_produto_madeira)
-- ============================================================================

-- Atualizar produtos com wood_essence para usar madeira_id correspondente
-- A correspondência é feita pelo nome popular da madeira (case-insensitive)
UPDATE products p
SET madeira_id = m.id
FROM mod_estoque_produto_madeira m
WHERE p.wood_essence IS NOT NULL
  AND p.wood_essence != ''
  AND p.madeira_id IS NULL
  AND p.hub_company_id = m.hub_company_id
  AND UPPER(TRIM(p.wood_essence)) = UPPER(TRIM(m.nome_popular));

-- Log de quantos produtos foram migrados
DO $$
DECLARE
  migrated_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO migrated_count
  FROM products
  WHERE wood_essence IS NOT NULL
    AND wood_essence != ''
    AND madeira_id IS NOT NULL;
  
  RAISE NOTICE 'Produtos migrados para madeira_id: %', migrated_count;
END $$;

-- Adicionar comentário explicativo
COMMENT ON COLUMN products.madeira_id IS 'Chave estrangeira para mod_estoque_produto_madeira. Produtos migrados do campo legado wood_essence mantêm ambos os campos por compatibilidade.';

COMMENT ON COLUMN products.wood_essence IS 'Campo legado mantido por compatibilidade. Novos produtos devem usar madeira_id. Produtos com madeira_id devem usar o nome_popular da madeira relacionada.';

