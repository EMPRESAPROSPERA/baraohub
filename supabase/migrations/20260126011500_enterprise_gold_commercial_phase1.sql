-- ============================================================================
-- Migração: Expansão Comercial Enterprise Gold - Fase 1
-- Data: 2026-01-26
-- Descrição: Implementa correlação PF/PJ e atributos dinâmicos (Padrão Ouro)
-- ============================================================================

-- 1. Expansão da tabela mod_crm.leads (Âncora de contatos)
-- Nota: A tabela física em mod_crm chama-se 'leads' conforme normalização anterior
ALTER TABLE mod_crm.leads 
ADD COLUMN IF NOT EXISTS related_pj_id UUID REFERENCES mod_crm.leads(id) ON DELETE SET NULL;

-- 2. Criar tabela de Atributos Dinâmicos
CREATE TABLE IF NOT EXISTS mod_crm.contact_attributes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id UUID NOT NULL REFERENCES mod_crm.leads(id) ON DELETE CASCADE,
    attr_type TEXT NOT NULL, -- 'phone', 'email', 'social', 'address_extra', 'custom'
    attr_label TEXT NOT NULL, -- 'WhatsApp', 'Trabalho', 'Pessoal', 'Instagram', etc
    attr_value TEXT NOT NULL,
    is_primary BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Índices para performance
CREATE INDEX IF NOT EXISTS idx_mod_crm_leads_related_pj_id ON mod_crm.leads(related_pj_id) WHERE related_pj_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_mod_crm_contact_attributes_contact_id ON mod_crm.contact_attributes(contact_id);
CREATE INDEX IF NOT EXISTS idx_mod_crm_contact_attributes_type_value ON mod_crm.contact_attributes(attr_type, attr_value);

-- 4. RLS (Herdar do multi-tenant do contato pai)
ALTER TABLE mod_crm.contact_attributes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mod_crm_contact_attributes_access"
  ON mod_crm.contact_attributes FOR ALL
  USING (
    contact_id IN (
      SELECT id FROM mod_crm.leads
    )
  );

-- 5. Trigger de data de atualização
CREATE TRIGGER mod_crm_contact_attributes_updated_at
  BEFORE UPDATE ON mod_crm.contact_attributes
  FOR EACH ROW 
  EXECUTE FUNCTION public.update_updated_at_column();

-- Comentários
COMMENT ON COLUMN mod_crm.leads.related_pj_id IS 'Link estrutural de Pessoa Física (PF) para Pessoa Jurídica (PJ) / Empresa';
COMMENT ON TABLE mod_crm.contact_attributes IS 'Atributos dinâmicos para contatos (Telefones infinitos, Emails, Redes Sociais, etc)';
