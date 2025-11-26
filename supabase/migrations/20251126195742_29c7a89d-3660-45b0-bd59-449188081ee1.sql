-- ============================================
-- Migration: DOF Traceability Across Workflow
-- ============================================
-- Adiciona colunas de rastreabilidade DOF (número + cor)
-- em todas as etapas: Orçamentos → Produção → Entregas

-- 1. ITENS DE ORÇAMENTO
ALTER TABLE mod_comercial_orcamentos_itens 
ADD COLUMN IF NOT EXISTS dof_lote_id UUID REFERENCES mod_erp_stock_dof_lotes(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS dof_number VARCHAR(100),
ADD COLUMN IF NOT EXISTS dof_color_tag VARCHAR(50);

COMMENT ON COLUMN mod_comercial_orcamentos_itens.dof_lote_id IS 'ID do lote DOF de origem da madeira';
COMMENT ON COLUMN mod_comercial_orcamentos_itens.dof_number IS 'Número do DOF para rastreamento';
COMMENT ON COLUMN mod_comercial_orcamentos_itens.dof_color_tag IS 'Cor identificadora do lote DOF';

-- 2. ORDENS DE PRODUÇÃO
ALTER TABLE production_orders 
ADD COLUMN IF NOT EXISTS dof_lote_id UUID REFERENCES mod_erp_stock_dof_lotes(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS dof_number VARCHAR(100),
ADD COLUMN IF NOT EXISTS dof_color_tag VARCHAR(50);

COMMENT ON COLUMN production_orders.dof_lote_id IS 'ID do lote DOF de origem da madeira';
COMMENT ON COLUMN production_orders.dof_number IS 'Número do DOF para rastreamento';
COMMENT ON COLUMN production_orders.dof_color_tag IS 'Cor identificadora do lote DOF';

-- 3. ENTREGAS
ALTER TABLE deliveries 
ADD COLUMN IF NOT EXISTS dof_lote_id UUID REFERENCES mod_erp_stock_dof_lotes(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS dof_number VARCHAR(100),
ADD COLUMN IF NOT EXISTS dof_color_tag VARCHAR(50);

COMMENT ON COLUMN deliveries.dof_lote_id IS 'ID do lote DOF de origem da madeira';
COMMENT ON COLUMN deliveries.dof_number IS 'Número do DOF para rastreamento';
COMMENT ON COLUMN deliveries.dof_color_tag IS 'Cor identificadora do lote DOF';

-- 4. ÍNDICES PARA PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_quote_items_dof_lote 
ON mod_comercial_orcamentos_itens(dof_lote_id) 
WHERE dof_lote_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_production_orders_dof_lote 
ON production_orders(dof_lote_id) 
WHERE dof_lote_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_deliveries_dof_lote 
ON deliveries(dof_lote_id) 
WHERE dof_lote_id IS NOT NULL;

-- Índices para busca por número DOF (comum em rastreamento)
CREATE INDEX IF NOT EXISTS idx_quote_items_dof_number 
ON mod_comercial_orcamentos_itens(dof_number) 
WHERE dof_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_production_orders_dof_number 
ON production_orders(dof_number) 
WHERE dof_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_deliveries_dof_number 
ON deliveries(dof_number) 
WHERE dof_number IS NOT NULL;