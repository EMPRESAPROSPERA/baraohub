-- ==========================================
-- MÓDULO: VENDAS (Legacy/Nicho Madereira)
-- Migration 005: Configurações de Orçamentos
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_vendas_quotation_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id UUID NOT NULL REFERENCES core_companies(id) ON DELETE CASCADE,
  default_validity_days INTEGER DEFAULT 7,
  default_delivery_days INTEGER DEFAULT 15,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(hub_company_id)
);

CREATE INDEX IF NOT EXISTS idx_mod_cv_quotation_settings_company ON mod_comercial_vendas_quotation_settings(hub_company_id);

COMMENT ON TABLE mod_comercial_vendas_quotation_settings IS '[mod_comercial_vendas] Configurações específicas para geração de orçamentos (prazos padrão, etc)';

-- RLS Policies
ALTER TABLE mod_comercial_vendas_quotation_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view settings for their company" ON mod_comercial_vendas_quotation_settings
  FOR SELECT
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM mod_rh_funcionarios 
      WHERE user_id = auth.uid()
    )
    OR
    hub_company_id IN (
       -- Fallback para superadmins ou profiles diretos se não houver funcionario
       SELECT id FROM core_companies WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Admins can update settings for their company" ON mod_comercial_vendas_quotation_settings
  FOR UPDATE
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM mod_rh_funcionarios 
      WHERE user_id = auth.uid() 
      AND (role = 'admin' OR role = 'manager')
    )
  );

CREATE POLICY "Admins can insert settings for their company" ON mod_comercial_vendas_quotation_settings
  FOR INSERT
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM mod_rh_funcionarios 
      WHERE user_id = auth.uid()
      AND (role = 'admin' OR role = 'manager')
    )
  );
