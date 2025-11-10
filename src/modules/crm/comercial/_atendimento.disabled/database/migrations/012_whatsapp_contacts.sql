-- ==========================================
-- ATENDIMENTO - CONTATOS WHATSAPP
-- Tabela dedicada para armazenar contatos do WhatsApp importados da Evolution API
-- Dependências: 001_atendimento_schema.sql, 003_atendimento_extended.sql, 005_n8n_setup_tracking.sql
-- ==========================================

-- ==========================================
-- 1. TABELA: mod_comercial_atendimento_whatsapp_contacts
-- Contatos do WhatsApp importados da Evolution API
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID NOT NULL REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  
  -- Campos da Evolution API (com prefixo ev_)
  ev_id TEXT NOT NULL, -- ID único da Evolution - chave de comparação
  ev_remote_jid TEXT NOT NULL, -- JID do WhatsApp (pode mudar se número mudar)
  ev_push_name TEXT, -- Nome do contato
  ev_profile_pic_url TEXT, -- URL da foto de perfil
  ev_instance_id UUID, -- ID da instância na Evolution API
  ev_is_group BOOLEAN DEFAULT false, -- Indica se é um grupo
  ev_is_saved BOOLEAN DEFAULT false, -- Indica se está salvo nos contatos
  ev_type TEXT, -- Tipo: contact, group, etc
  ev_created_at TIMESTAMPTZ, -- Data de criação na Evolution API
  ev_updated_at TIMESTAMPTZ, -- Última atualização na Evolution API
  
  -- Campos do Sistema
  client_id UUID REFERENCES mod_comercial_atendimento_clients(id) ON DELETE SET NULL,
  conversation_id UUID REFERENCES mod_comercial_atendimento_chat_conversations(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true, -- false quando não aparece mais nas buscas
  deleted_at TIMESTAMPTZ, -- Soft delete - quando foi marcado como inativo
  last_seen_at TIMESTAMPTZ, -- Última vez que apareceu em uma busca
  import_source TEXT DEFAULT 'evolution_api' CHECK (import_source IN ('evolution_api', 'manual', 'crm_sync', 'migration')),
  tags TEXT[] DEFAULT '{}', -- Tags customizadas
  notes TEXT, -- Notas sobre o contato
  metadata JSONB DEFAULT '{}'::jsonb, -- Dados extras customizados
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Constraint: mesmo ev_id pode existir em instâncias diferentes, mas não na mesma instância
  UNIQUE(instance_id, ev_id)
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_ev_id ON mod_comercial_atendimento_whatsapp_contacts(ev_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_ev_remote_jid ON mod_comercial_atendimento_whatsapp_contacts(ev_remote_jid);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_instance_id ON mod_comercial_atendimento_whatsapp_contacts(instance_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_company_id ON mod_comercial_atendimento_whatsapp_contacts(company_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_client_id ON mod_comercial_atendimento_whatsapp_contacts(client_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_conversation_id ON mod_comercial_atendimento_whatsapp_contacts(conversation_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_is_active ON mod_comercial_atendimento_whatsapp_contacts(is_active);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_deleted_at ON mod_comercial_atendimento_whatsapp_contacts(deleted_at);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_last_seen_at ON mod_comercial_atendimento_whatsapp_contacts(last_seen_at);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_ev_is_group ON mod_comercial_atendimento_whatsapp_contacts(ev_is_group);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_ev_is_saved ON mod_comercial_atendimento_whatsapp_contacts(ev_is_saved);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_instance_active ON mod_comercial_atendimento_whatsapp_contacts(instance_id, is_active) WHERE is_active = true;

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_contacts IS 'Contatos do WhatsApp importados da Evolution API com histórico completo de mudanças';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts.ev_id IS 'ID único do contato na Evolution API - usado como chave de comparação (imutável)';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts.ev_remote_jid IS 'JID do WhatsApp (pode mudar se o número for alterado)';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts.is_active IS 'Indica se o contato está ativo (aparece nas buscas recentes). false quando não é mais encontrado';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts.deleted_at IS 'Data em que o contato foi marcado como inativo (soft delete)';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts.last_seen_at IS 'Última vez que o contato apareceu em uma busca da Evolution API';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts.import_source IS 'Origem do contato: evolution_api (importado), manual (criado manualmente), crm_sync (sincronizado do CRM), migration (migrado)';

-- ==========================================
-- 2. TABELA: mod_comercial_atendimento_whatsapp_contacts_history
-- Histórico de mudanças nos contatos
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_contacts_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES mod_comercial_atendimento_whatsapp_contacts(id) ON DELETE CASCADE,
  change_type TEXT NOT NULL CHECK (change_type IN ('created', 'updated', 'deleted', 'reactivated')),
  old_data JSONB, -- Snapshot dos dados antes da mudança
  new_data JSONB, -- Snapshot dos dados após a mudança
  changed_fields TEXT[], -- Lista de campos que mudaram
  changed_at TIMESTAMPTZ DEFAULT NOW(),
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_history_contact_id ON mod_comercial_atendimento_whatsapp_contacts_history(contact_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_history_change_type ON mod_comercial_atendimento_whatsapp_contacts_history(change_type);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_history_changed_at ON mod_comercial_atendimento_whatsapp_contacts_history(changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_history_contact_changed ON mod_comercial_atendimento_whatsapp_contacts_history(contact_id, changed_at DESC);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_contacts_history IS 'Histórico completo de todas as mudanças nos contatos do WhatsApp para auditoria';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts_history.change_type IS 'Tipo de mudança: created (criado), updated (atualizado), deleted (marcado como inativo), reactivated (reativado)';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts_history.old_data IS 'Snapshot completo dos dados antes da mudança';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts_history.new_data IS 'Snapshot completo dos dados após a mudança';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_contacts_history.changed_fields IS 'Lista de nomes dos campos que foram alterados nesta mudança';

-- ==========================================
-- 3. TRIGGER: Atualizar updated_at automaticamente
-- ==========================================

CREATE OR REPLACE FUNCTION trigger_update_whatsapp_contacts_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_whatsapp_contacts_updated_at
  BEFORE UPDATE ON mod_comercial_atendimento_whatsapp_contacts
  FOR EACH ROW
  EXECUTE FUNCTION trigger_update_whatsapp_contacts_updated_at();

-- ==========================================
-- 4. TRIGGER: Registrar mudanças no histórico
-- ==========================================

CREATE OR REPLACE FUNCTION trigger_log_whatsapp_contact_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  changed_fields_array TEXT[];
  change_type_value TEXT;
BEGIN
  -- Determinar tipo de mudança
  IF TG_OP = 'INSERT' THEN
    change_type_value := 'created';
    changed_fields_array := ARRAY(SELECT jsonb_object_keys(to_jsonb(NEW)));
  ELSIF TG_OP = 'UPDATE' THEN
    -- Verificar se está sendo reativado
    IF OLD.is_active = false AND NEW.is_active = true AND OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
      change_type_value := 'reactivated';
    ELSIF NEW.is_active = false AND OLD.is_active = true AND NEW.deleted_at IS NOT NULL THEN
      change_type_value := 'deleted';
    ELSE
      change_type_value := 'updated';
    END IF;
    
    -- Detectar campos que mudaram
    SELECT ARRAY_AGG(key) INTO changed_fields_array
    FROM (
      SELECT key
      FROM jsonb_each(to_jsonb(NEW))
      EXCEPT
      SELECT key
      FROM jsonb_each(to_jsonb(OLD))
      UNION
      SELECT key
      FROM jsonb_each(to_jsonb(OLD))
      WHERE (to_jsonb(OLD) ->> key) IS DISTINCT FROM (to_jsonb(NEW) ->> key)
    ) changed;
  END IF;
  
  -- Inserir registro no histórico
  INSERT INTO mod_comercial_atendimento_whatsapp_contacts_history (
    contact_id,
    change_type,
    old_data,
    new_data,
    changed_fields,
    changed_by
  ) VALUES (
    NEW.id,
    change_type_value,
    CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE NULL END,
    to_jsonb(NEW),
    changed_fields_array,
    auth.uid()
  );
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_log_whatsapp_contact_changes
  AFTER INSERT OR UPDATE ON mod_comercial_atendimento_whatsapp_contacts
  FOR EACH ROW
  EXECUTE FUNCTION trigger_log_whatsapp_contact_changes();

-- ==========================================
-- 5. ATUALIZAR TABELA mod_comercial_atendimento_clients
-- Adicionar campos para vinculação com contatos WhatsApp
-- ==========================================

-- Adicionar coluna whatsapp_contact_id se não existir
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_clients' 
    AND column_name = 'whatsapp_contact_id'
  ) THEN
    ALTER TABLE mod_comercial_atendimento_clients 
      ADD COLUMN whatsapp_contact_id UUID REFERENCES mod_comercial_atendimento_whatsapp_contacts(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_clients_whatsapp_contact_id ON mod_comercial_atendimento_clients(whatsapp_contact_id);
    
    COMMENT ON COLUMN mod_comercial_atendimento_clients.whatsapp_contact_id IS 'Referência ao contato WhatsApp importado da Evolution API';
  END IF;
END $$;

-- Adicionar coluna import_source se não existir
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_clients' 
    AND column_name = 'import_source'
  ) THEN
    ALTER TABLE mod_comercial_atendimento_clients 
      ADD COLUMN import_source TEXT CHECK (import_source IN ('manual', 'whatsapp_import', 'crm_sync', 'migration')) DEFAULT 'manual';
    
    CREATE INDEX IF NOT EXISTS idx_clients_import_source ON mod_comercial_atendimento_clients(import_source);
    
    COMMENT ON COLUMN mod_comercial_atendimento_clients.import_source IS 'Origem do cliente: manual (criado manualmente), whatsapp_import (importado do WhatsApp), crm_sync (sincronizado do CRM), migration (migrado)';
  END IF;
END $$;

-- ==========================================
-- FIM DA MIGRATION
-- ==========================================

