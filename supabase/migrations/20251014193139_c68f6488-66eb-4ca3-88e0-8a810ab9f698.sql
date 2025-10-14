-- Verificar se temos backup dos dados antes da migração
-- Se não houver, vamos definir estoque 0 como padrão seguro
UPDATE products 
SET stock_quantity = 0 
WHERE stock_quantity IS NULL;

-- Garantir que não há valores NULL no futuro
ALTER TABLE products 
ALTER COLUMN stock_quantity SET NOT NULL;

-- Atualizar produtos de Deck e Forro automaticamente para m2 se ainda não estiverem
UPDATE products 
SET unit_of_measure = 'm2' 
WHERE wood_type IN ('Deck', 'Forro') 
  AND unit_of_measure = 'un';

COMMENT ON COLUMN products.stock_quantity IS 'Quantidade em estoque com suporte a decimais (ex: 16.5 m²) - Nunca deve ser NULL';