-- ==========================================
-- MÓDULO: ATENDIMENTO LIVE
-- Descrição: Gestão de conversas WhatsApp e atendimento em tempo real
-- Dependências: Core (profiles, auth.users), CRM (companies, negocios) [opcional]
-- ==========================================

-- ==========================================
-- 1. TABELA: mod_comercial_atendimento_chat_conversations
-- Conversas do WhatsApp/chat
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  whatsapp_id TEXT NOT NULL UNIQUE,
  instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  contact_name TEXT,
  contact_phone TEXT NOT NULL,
  contact_avatar_url TEXT,
  last_message TEXT,
  last_message_at TIMESTAMPTZ,
  unread_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'archived')),
  assigned_to UUID REFERENCES core_profiles(user_id) ON DELETE SET NULL,
  company_id UUID REFERENCES mod_comercial_crm_companies(id) ON DELETE SET NULL,
  negocio_id UUID REFERENCES mod_comercial_crm_negocios(id) ON DELETE SET NULL,
  tags TEXT[] DEFAULT '{}',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_chat_conversations_instance_id ON mod_comercial_atendimento_chat_conversations(instance_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_chat_conversations_contact_phone ON mod_comercial_atendimento_chat_conversations(contact_phone);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_chat_conversations_assigned_to ON mod_comercial_atendimento_chat_conversations(assigned_to);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_chat_conversations_status ON mod_comercial_atendimento_chat_conversations(status);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_chat_conversations_updated_at ON mod_comercial_atendimento_chat_conversations(updated_at DESC);

COMMENT ON TABLE mod_comercial_atendimento_chat_conversations IS 'Conversas do WhatsApp/chat gerenciadas pelo sistema';

-- ==========================================
-- 2. TABELA: mod_comercial_atendimento_chat_conversations_messages
-- Mensagens das conversas
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_chat_conversations_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES mod_comercial_atendimento_chat_conversations(id) ON DELETE CASCADE,
  whatsapp_message_id TEXT NOT NULL UNIQUE,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'audio', 'video', 'document', 'sticker', 'location')),
  content TEXT,
  media_url TEXT,
  is_from_me BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read', 'failed')),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_chat_messages_conversation_id ON mod_comercial_atendimento_chat_conversations_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_chat_messages_created_at ON mod_comercial_atendimento_chat_conversations_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_chat_messages_is_from_me ON mod_comercial_atendimento_chat_conversations_messages(is_from_me);

COMMENT ON TABLE mod_comercial_atendimento_chat_conversations_messages IS 'Mensagens das conversas do WhatsApp';

-- ==========================================
-- 3. TABELA: mod_comercial_atendimento_whatsapp_instances
-- Instâncias WhatsApp conectadas
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_name TEXT NOT NULL UNIQUE,
  instance_key TEXT NOT NULL,
  qr_code TEXT,
  status TEXT DEFAULT 'disconnected' CHECK (status IN ('connected', 'disconnected', 'qr', 'error')),
  phone_number TEXT,
  webhook_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_whatsapp_instances_status ON mod_comercial_atendimento_whatsapp_instances(status);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_whatsapp_instances_is_active ON mod_comercial_atendimento_whatsapp_instances(is_active);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_instances IS 'Instâncias do WhatsApp Evolution API conectadas ao sistema';

-- ==========================================
-- 4. TABELA: mod_comercial_atendimento_whatsapp_seller_assignments
-- Atribuição de vendedores a instâncias
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_seller_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID NOT NULL REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES core_profiles(user_id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(instance_id, seller_id)
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_seller_assignments_instance_id ON mod_comercial_atendimento_whatsapp_seller_assignments(instance_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_seller_assignments_seller_id ON mod_comercial_atendimento_whatsapp_seller_assignments(seller_id);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_seller_assignments IS 'Atribuição de vendedores a instâncias WhatsApp';

-- ==========================================
-- 5. TABELA: mod_comercial_atendimento_conversation_logs
-- Logs de ações em conversas
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_conversation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES mod_comercial_atendimento_chat_conversations(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('assigned', 'transferred', 'resolved', 'reopened', 'tagged', 'note')),
  description TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_conversation_logs_conversation_id ON mod_comercial_atendimento_conversation_logs(conversation_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_conversation_logs_action_type ON mod_comercial_atendimento_conversation_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_conversation_logs_created_at ON mod_comercial_atendimento_conversation_logs(created_at DESC);

COMMENT ON TABLE mod_comercial_atendimento_conversation_logs IS 'Histórico de ações realizadas em conversas';

-- ==========================================
-- FIM DO SCHEMA ATENDIMENTO
-- ==========================================



