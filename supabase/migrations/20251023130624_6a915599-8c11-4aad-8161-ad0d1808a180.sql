-- Adicionar coluna calc_snapshot para persistir indicadores de precificação
ALTER TABLE quote_items 
ADD COLUMN IF NOT EXISTS calc_snapshot JSONB DEFAULT NULL;

-- Criar índice para buscar itens com snapshot
CREATE INDEX IF NOT EXISTS idx_quote_items_calc_snapshot ON quote_items USING GIN(calc_snapshot) WHERE calc_snapshot IS NOT NULL;

COMMENT ON COLUMN quote_items.calc_snapshot IS 'Snapshot de precificação persistido no momento da criação do orçamento: {price, direct_cost, var_costs, mc_value, mc_percent, markup, taxes, fees, commission}';