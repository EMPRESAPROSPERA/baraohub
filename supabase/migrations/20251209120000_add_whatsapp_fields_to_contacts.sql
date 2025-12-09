-- ============================================================================
-- Migração: Adicionar campos WhatsApp na tabela unificada de contatos
-- Data: 2025-12-09
-- Módulo: Comercial Base
-- Descrição: Adiciona campos específicos do WhatsApp para permitir criação
--            de contatos comerciais a partir de contatos WhatsApp
-- ============================================================================

-- Adicionar relação com contato WhatsApp
ALTER TABLE mod_comercial_contacts
ADD COLUMN IF NOT EXISTS whatsapp_contact_id UUID 
REFERENCES mod_comercial_atendimento_whatsapp_contacts(id) ON DELETE SET NULL;

-- Adicionar campos específicos do WhatsApp
ALTER TABLE mod_comercial_contacts
ADD COLUMN IF NOT EXISTS ev_id TEXT,
ADD COLUMN IF NOT EXISTS ev_remote_jid TEXT, -- JID do WhatsApp
ADD COLUMN IF NOT EXISTS ev_instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS ev_is_group BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS ev_is_saved BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS ev_type TEXT;

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_whatsapp_contact_id 
  ON mod_comercial_contacts(whatsapp_contact_id) 
  WHERE whatsapp_contact_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_ev_remote_jid 
  ON mod_comercial_contacts(ev_remote_jid) 
  WHERE ev_remote_jid IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_ev_id 
  ON mod_comercial_contacts(ev_id) 
  WHERE ev_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_comercial_contacts_ev_instance_id 
  ON mod_comercial_contacts(ev_instance_id) 
  WHERE ev_instance_id IS NOT NULL;

-- Constraint para garantir que ev_remote_jid seja único quando presente
CREATE UNIQUE INDEX IF NOT EXISTS idx_mod_comercial_contacts_ev_remote_jid_unique 
  ON mod_comercial_contacts(ev_remote_jid) 
  WHERE ev_remote_jid IS NOT NULL;

-- Comentários de documentação
COMMENT ON COLUMN mod_comercial_contacts.whatsapp_contact_id IS 'FK para mod_comercial_atendimento_whatsapp_contacts - Vincula contato comercial ao contato WhatsApp original';
COMMENT ON COLUMN mod_comercial_contacts.ev_id IS 'ID único do contato na Evolution API';
COMMENT ON COLUMN mod_comercial_contacts.ev_remote_jid IS 'JID (Jabber ID) do WhatsApp - formato: 5511999999999@s.whatsapp.net';
COMMENT ON COLUMN mod_comercial_contacts.ev_instance_id IS 'FK para instância WhatsApp que originou este contato';
COMMENT ON COLUMN mod_comercial_contacts.ev_is_group IS 'Indica se o contato é um grupo WhatsApp';
COMMENT ON COLUMN mod_comercial_contacts.ev_is_saved IS 'Indica se o contato está salvo nos contatos do WhatsApp';
COMMENT ON COLUMN mod_comercial_contacts.ev_type IS 'Tipo do contato na Evolution API (contact, group, etc)';

