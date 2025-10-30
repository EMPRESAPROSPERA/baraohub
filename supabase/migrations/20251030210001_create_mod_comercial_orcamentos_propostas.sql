-- ============================================================================
-- Migração: Criar tabela modular de orçamentos/propostas
-- Data: 2025-10-30
-- Módulo: Comercial > Orçamentos
-- Descrição: Propostas comerciais (quotes)
-- ============================================================================

CREATE TABLE IF NOT EXISTS mod_comercial_orcamentos_propostas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES mod_comercial_clientes(id),
  hub_company_id UUID REFERENCES core_hub_companies(id),
  hub_unit_id UUID REFERENCES core_hub_business_units(id),
  company_id UUID,
  
  -- Dados do orçamento
  quote_type TEXT DEFAULT 'furniture' CHECK (quote_type IN ('furniture', 'wood', 'standard')),
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'sent', 'approved', 'rejected', 'won', 'lost')),
  document_number TEXT,
  
  -- Valores
  gross_amount NUMERIC,
  discount_amount NUMERIC DEFAULT 0,
  net_amount NUMERIC,
  card_fee_amount NUMERIC DEFAULT 0,
  amount_to_receive NUMERIC,
  received_amount NUMERIC DEFAULT 0,
  total NUMERIC NOT NULL DEFAULT 0,
  
  -- Vendedor
  salesperson_id UUID REFERENCES profiles(user_id),
  salesperson_name TEXT,
  
  -- Pagamento
  payment_method_id UUID REFERENCES payment_methods(id),
  payment_terms TEXT,
  
  -- Datas
  valid_until DATE,
  due_date DATE,
  sale_date DATE,
  sale_type TEXT DEFAULT 'PED',
  
  -- Outros
  customer_name TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  notes TEXT,
  pdf_url TEXT,
  financial_entry_id UUID,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices (mesmos da tabela original para manter performance)
CREATE INDEX idx_mod_com_orc_propostas_hub_company ON mod_comercial_orcamentos_propostas(hub_company_id);
CREATE INDEX idx_mod_com_orc_propostas_hub_unit ON mod_comercial_orcamentos_propostas(hub_unit_id);
CREATE INDEX idx_mod_com_orc_propostas_customer ON mod_comercial_orcamentos_propostas(customer_id);
CREATE INDEX idx_mod_com_orc_propostas_company_type ON mod_comercial_orcamentos_propostas(company_id, quote_type);
CREATE INDEX idx_mod_com_orc_propostas_document_number ON mod_comercial_orcamentos_propostas(document_number) WHERE document_number IS NOT NULL;
CREATE INDEX idx_mod_com_orc_propostas_sale_date ON mod_comercial_orcamentos_propostas(sale_date) WHERE sale_date IS NOT NULL;
CREATE INDEX idx_mod_com_orc_propostas_salesperson ON mod_comercial_orcamentos_propostas(salesperson_id) WHERE salesperson_id IS NOT NULL;

-- RLS
ALTER TABLE mod_comercial_orcamentos_propostas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mod_com_orc_propostas_access"
  ON mod_comercial_orcamentos_propostas FOR ALL
  USING (
    (SELECT role FROM core_profiles WHERE user_id = auth.uid()) = 'superadmin'
    OR hub_company_id IN (SELECT id FROM core_hub_companies WHERE status = 'active')
  );

-- Triggers
CREATE TRIGGER mod_com_orc_propostas_updated_at
  BEFORE UPDATE ON mod_comercial_orcamentos_propostas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER mod_com_orc_propostas_auto_deduct_stock
  AFTER UPDATE ON mod_comercial_orcamentos_propostas
  FOR EACH ROW EXECUTE FUNCTION auto_deduct_stock_on_quote_won();

CREATE TRIGGER mod_com_orc_propostas_validate_min_mc
  BEFORE UPDATE ON mod_comercial_orcamentos_propostas
  FOR EACH ROW EXECUTE FUNCTION validate_min_mc_on_quote();

-- Comentários
COMMENT ON TABLE mod_comercial_orcamentos_propostas IS 'Módulo Comercial > Orçamentos - Propostas comerciais (quotes)';
COMMENT ON COLUMN mod_comercial_orcamentos_propostas.quote_type IS 'Tipo: furniture (móveis), wood (madeiras), standard';
COMMENT ON COLUMN mod_comercial_orcamentos_propostas.status IS 'Status: draft, pending, sent, approved, rejected, won, lost';


