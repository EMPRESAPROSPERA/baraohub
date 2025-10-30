-- ============================================================================
-- Migração: Criar tabela modular de itens de orçamento
-- Data: 2025-10-30
-- Módulo: Comercial > Orçamentos
-- Descrição: Itens/produtos dos orçamentos (quote_items)
-- ============================================================================

CREATE TABLE IF NOT EXISTS mod_comercial_orcamentos_itens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID NOT NULL REFERENCES mod_comercial_orcamentos_propostas(id) ON DELETE CASCADE,
  product_name TEXT,
  product_code TEXT,
  quantity NUMERIC NOT NULL DEFAULT 1,
  unit_price NUMERIC NOT NULL DEFAULT 0,
  total_price NUMERIC NOT NULL DEFAULT 0,
  calc_snapshot JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX idx_mod_com_orc_itens_quote_id ON mod_comercial_orcamentos_itens(quote_id);
CREATE INDEX idx_mod_com_orc_itens_product_code ON mod_comercial_orcamentos_itens(product_code);
CREATE INDEX idx_mod_com_orc_itens_calc_snapshot ON mod_comercial_orcamentos_itens USING gin(calc_snapshot) WHERE calc_snapshot IS NOT NULL;

-- RLS
ALTER TABLE mod_comercial_orcamentos_itens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mod_com_orc_itens_access"
  ON mod_comercial_orcamentos_itens FOR ALL
  USING (
    quote_id IN (
      SELECT id FROM mod_comercial_orcamentos_propostas
      WHERE (SELECT role FROM core_profiles WHERE user_id = auth.uid()) = 'superadmin'
        OR hub_company_id IN (SELECT id FROM core_hub_companies WHERE status = 'active')
    )
  );

-- Trigger
CREATE TRIGGER mod_com_orc_itens_updated_at
  BEFORE UPDATE ON mod_comercial_orcamentos_itens
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Comentários
COMMENT ON TABLE mod_comercial_orcamentos_itens IS 'Módulo Comercial > Orçamentos - Itens/produtos dos orçamentos';
COMMENT ON COLUMN mod_comercial_orcamentos_itens.calc_snapshot IS 'Snapshot dos cálculos de precificação (JSONB)';
COMMENT ON COLUMN mod_comercial_orcamentos_itens.quote_id IS 'FK para mod_comercial_orcamentos_propostas (ON DELETE CASCADE)';


