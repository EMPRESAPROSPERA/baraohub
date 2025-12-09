-- ============================================================================
-- Migração: Criar tabela unificada de contatos, leads e clientes
-- Data: 2025-12-09
-- Módulo: Comercial Base
-- Descrição: Tabela unificada que substitui mod_marketing_leads, commercial_leads,
--            mod_comercial_crm_deals, mod_comercial_clientes e customers
-- ============================================================================

-- Criar enum para status unificado se não existir
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'contact_status') THEN
        CREATE TYPE contact_status AS ENUM (
            'prospect',      -- Contato inicial (ex: lead novo)
            'lead',          -- Lead qualificado
            'qualified',     -- Qualificado para proposta
            'opportunity',   -- Oportunidade em negociação
            'proposal',      -- Proposta enviada
            'negotiation',   -- Em negociação
            'customer',      -- Cliente (ganho)
            'lost',          -- Perdido
            'inactive'       -- Inativo
        );
    END IF;
END $$;

-- Tabela unificada de contatos
CREATE TABLE IF NOT EXISTS mod_comercial_contacts (
  -- Identificação
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Dados Básicos
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  document TEXT, -- CPF/CNPJ
  entity_type TEXT CHECK (entity_type IN ('PF', 'PJ', 'CONTACT')) DEFAULT 'CONTACT',
  
  -- Endereço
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
  state TEXT,
  zip_code TEXT,
  
  -- Status e Classificação
  status TEXT NOT NULL DEFAULT 'prospect' CHECK (status IN (
    'prospect',      -- Contato inicial (ex: lead novo)
    'lead',          -- Lead qualificado
    'qualified',     -- Qualificado para proposta
    'opportunity',   -- Oportunidade em negociação
    'proposal',      -- Proposta enviada
    'negotiation',   -- Em negociação
    'customer',      -- Cliente (ganho)
    'lost',          -- Perdido
    'inactive'       -- Inativo
  )),
  
  -- Origem e Rastreamento
  source TEXT, -- 'whatsapp', 'google_ads', 'meta_ads', 'landing_page', 'manual', 'referral'
  campaign_id UUID,
  landing_page_id UUID,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  
  -- Interesse e Orçamento
  interest TEXT,
  budget_range TEXT,
  estimated_value NUMERIC(15,2),
  
  -- Atribuição
  assigned_to UUID REFERENCES auth.users(id),
  owner_id UUID REFERENCES auth.users(id),
  
  -- Prioridade
  priority TEXT CHECK (priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
  
  -- Notas e Observações
  notes TEXT,
  tags TEXT[],
  
  -- Relacionamentos Multi-Tenant
  hub_company_id UUID NOT NULL REFERENCES core_hub_companies(id),
  hub_unit_id UUID REFERENCES core_hub_business_units(id),
  company_id UUID, -- Legacy
  scope_set_id UUID REFERENCES core_hub_scope_sets(id),
  
  -- Metadados
  metadata JSONB DEFAULT '{}'::jsonb, -- Dados adicionais flexíveis
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_contact_at TIMESTAMPTZ,
  converted_at TIMESTAMPTZ, -- Quando virou cliente
  
  -- Flags
  is_active BOOLEAN DEFAULT true,
  is_global BOOLEAN DEFAULT false,
  effective_scope hub_tenant_scope DEFAULT 'per_company'
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_hub_company_id 
  ON mod_comercial_contacts(hub_company_id);
  
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_hub_unit_id 
  ON mod_comercial_contacts(hub_unit_id);
  
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_status 
  ON mod_comercial_contacts(status);
  
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_email 
  ON mod_comercial_contacts(email) WHERE email IS NOT NULL;
  
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_phone 
  ON mod_comercial_contacts(phone) WHERE phone IS NOT NULL;
  
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_document 
  ON mod_comercial_contacts(document) WHERE document IS NOT NULL;
  
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_assigned_to 
  ON mod_comercial_contacts(assigned_to) WHERE assigned_to IS NOT NULL;
  
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_source 
  ON mod_comercial_contacts(source) WHERE source IS NOT NULL;
  
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_created_at 
  ON mod_comercial_contacts(created_at);
  
-- Índice composto para busca rápida
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_company_status 
  ON mod_comercial_contacts(hub_company_id, status);

-- RLS (Row Level Security)
ALTER TABLE mod_comercial_contacts ENABLE ROW LEVEL SECURITY;

-- Policy baseada em hub_company_id
CREATE POLICY "mod_comercial_contacts_access_policy"
  ON mod_comercial_contacts FOR ALL
  USING (
    hub_company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
  );

-- Triggers
CREATE TRIGGER mod_comercial_contacts_updated_at
  BEFORE UPDATE ON mod_comercial_contacts
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger de auditoria (se a função existir)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'audit_company_access') THEN
        CREATE TRIGGER mod_comercial_contacts_audit
          AFTER INSERT OR UPDATE OR DELETE ON mod_comercial_contacts
          FOR EACH ROW 
          EXECUTE FUNCTION audit_company_access();
    END IF;
END $$;

-- Comentários de documentação
COMMENT ON TABLE mod_comercial_contacts IS 'Módulo Comercial Base - Tabela unificada de contatos, leads e clientes';
COMMENT ON COLUMN mod_comercial_contacts.hub_company_id IS 'FK para core_hub_companies - Sistema multi-tenant';
COMMENT ON COLUMN mod_comercial_contacts.entity_type IS 'Tipo: PF (Pessoa Física), PJ (Pessoa Jurídica) ou CONTACT (Contato genérico)';
COMMENT ON COLUMN mod_comercial_contacts.status IS 'Status do contato no funil: prospect, lead, qualified, opportunity, proposal, negotiation, customer, lost, inactive';
COMMENT ON COLUMN mod_comercial_contacts.metadata IS 'Dados adicionais flexíveis em formato JSONB para preservar informações específicas de cada origem';

