-- ============================================================================
-- Migração: Criar tabela modular de clientes
-- Data: 2025-10-30
-- Módulo: Comercial
-- Descrição: Tabela compartilhada entre submódulos comerciais
-- ============================================================================

-- Tabela modular de clientes (compartilhada entre submódulos)
CREATE TABLE IF NOT EXISTS mod_comercial_clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  document TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  street_type TEXT,
  street_name TEXT,
  number TEXT,
  block TEXT,
  lot TEXT,
  neighborhood TEXT,
  condominium TEXT,
  km TEXT,
  city TEXT,
  customer_type TEXT CHECK (customer_type IN ('PF', 'PJ')),
  hub_company_id UUID REFERENCES core_hub_companies(id),
  hub_unit_id UUID REFERENCES core_hub_business_units(id),
  company_id UUID,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX idx_mod_comercial_clientes_hub_company ON mod_comercial_clientes(hub_company_id);
CREATE INDEX idx_mod_comercial_clientes_hub_unit ON mod_comercial_clientes(hub_unit_id);
CREATE INDEX idx_mod_comercial_clientes_type ON mod_comercial_clientes(customer_type);
CREATE INDEX idx_mod_comercial_clientes_city ON mod_comercial_clientes(city);

-- RLS (Row Level Security)
ALTER TABLE mod_comercial_clientes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mod_comercial_clientes_access_policy"
  ON mod_comercial_clientes FOR ALL
  USING (
    (SELECT role FROM core_profiles WHERE user_id = auth.uid()) = 'superadmin'
    OR hub_company_id IN (
      SELECT id FROM core_hub_companies WHERE status = 'active'
    )
  );

-- Triggers
CREATE TRIGGER mod_comercial_clientes_updated_at
  BEFORE UPDATE ON mod_comercial_clientes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER mod_comercial_clientes_audit
  AFTER INSERT OR UPDATE OR DELETE ON mod_comercial_clientes
  FOR EACH ROW EXECUTE FUNCTION audit_company_access();

-- Comentários de documentação
COMMENT ON TABLE mod_comercial_clientes IS 'Módulo Comercial - Cadastro de clientes compartilhado entre submódulos';
COMMENT ON COLUMN mod_comercial_clientes.hub_company_id IS 'FK para core_hub_companies - Sistema multi-tenant';
COMMENT ON COLUMN mod_comercial_clientes.customer_type IS 'Tipo: PF (Pessoa Física) ou PJ (Pessoa Jurídica)';

