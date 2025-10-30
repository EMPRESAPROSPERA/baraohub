-- ============================================================================
-- Migração: Criar tabela modular de lançamentos de caixa
-- Data: 2025-10-30
-- Módulo: Financeiro
-- Descrição: Lançamentos financeiros de caixa (cash_entries)
-- ============================================================================

CREATE TABLE IF NOT EXISTS mod_financeiro_lancamentos_caixa (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id UUID REFERENCES core_hub_companies(id),
  hub_unit_id UUID REFERENCES core_hub_business_units(id),
  company_id UUID,
  
  date DATE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('receita', 'despesa')),
  account TEXT,
  amount NUMERIC NOT NULL,
  source_ref TEXT,
  description TEXT,
  
  chart_account_id UUID,
  cost_center_id UUID,
  bank_account_id UUID,
  payment_method_id UUID,
  customer_supplier_id UUID,
  payment_date DATE,
  status TEXT,
  
  recurrence_type TEXT,
  recurrence_end_date DATE,
  document_number TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices (mesmos da tabela original)
CREATE INDEX idx_mod_fin_lanc_caixa_hub_company ON mod_financeiro_lancamentos_caixa(hub_company_id);
CREATE INDEX idx_mod_fin_lanc_caixa_hub_unit ON mod_financeiro_lancamentos_caixa(hub_unit_id);
CREATE INDEX idx_mod_fin_lanc_caixa_source_ref ON mod_financeiro_lancamentos_caixa(source_ref);

-- RLS
ALTER TABLE mod_financeiro_lancamentos_caixa ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mod_fin_lanc_caixa_access"
  ON mod_financeiro_lancamentos_caixa FOR ALL
  USING (
    (SELECT role FROM core_profiles WHERE user_id = auth.uid()) = 'superadmin'
    OR hub_company_id IN (SELECT id FROM core_hub_companies WHERE status = 'active')
  );

-- Triggers
CREATE TRIGGER mod_fin_lanc_caixa_updated_at
  BEFORE UPDATE ON mod_financeiro_lancamentos_caixa
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER mod_fin_lanc_caixa_create_cogs
  AFTER INSERT ON mod_financeiro_lancamentos_caixa
  FOR EACH ROW EXECUTE FUNCTION create_cogs_on_revenue();

-- Comentários
COMMENT ON TABLE mod_financeiro_lancamentos_caixa IS 'Módulo Financeiro - Lançamentos de caixa (receitas e despesas)';
COMMENT ON COLUMN mod_financeiro_lancamentos_caixa.type IS 'Tipo: receita ou despesa';
COMMENT ON COLUMN mod_financeiro_lancamentos_caixa.status IS 'Status: pendente, pago, efetivado, cancelado';
COMMENT ON COLUMN mod_financeiro_lancamentos_caixa.source_ref IS 'Referência da origem do lançamento';

