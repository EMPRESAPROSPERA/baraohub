
-- Padronizar tipos de lançamentos financeiros
-- Converter 'in' para 'receita' e 'out' para 'despesa'

UPDATE cash_entries 
SET type = CASE 
  WHEN type = 'in' THEN 'receita'
  WHEN type = 'out' THEN 'despesa'
  ELSE type 
END
WHERE type IN ('in', 'out');

-- Adicionar comentário explicativo
COMMENT ON COLUMN cash_entries.type IS 'Tipo do lançamento: receita ou despesa (padrão brasileiro)';
