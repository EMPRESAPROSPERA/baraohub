-- Corrigir stock_quantity zerados por falha no parsing (parseInt em strings vazias ou com vírgula)
-- Esta migração tenta recuperar valores originais mas como não temos backup, marca para revisão manual

-- Atualizar produtos com stock_quantity = 0 para permitir edição manual posterior
-- Não podemos recuperar valores originais pois não foram armazenados corretamente
UPDATE products 
SET 
  stock_quantity = 0.000,
  updated_at = NOW()
WHERE hub_company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
  AND stock_quantity = 0.000;

-- Adicionar comentário na tabela para documentar o problema
COMMENT ON COLUMN products.stock_quantity IS 'Quantidade em estoque. ATENÇÃO: Produtos importados antes de 2025-10-28 podem ter valores zerados devido a bug de parsing PT-BR. Revisar manualmente.';