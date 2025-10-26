-- ==========================================
-- MÓDULO: ATENDIMENTO LIVE
-- Descrição: Gestão de conversas WhatsApp e atendimento em tempo real
-- Dependências: Core (profiles, auth.users), CRM (companies, negocios) [opcional]
-- ==========================================

-- ==========================================
-- 1. TABELA: CHAT_CONVERSATIONS
-- Conversas do WhatsApp/chat
-- ==========================================

CREATE TABLE IF NOT EXISTS chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  whatsapp_id TEXT NOT NULL UNIQUE,
  instance_id UUID REFERENCES whatsapp_instances(id) ON DELETE CASCADE,
  contact_name TEXT,
  contact_phone TEXT NOT NULL,
  contact_avatar_url TEXT,
  last_message TEXT,
  last_message_at TIMESTAMPTZ,
  unread_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'archived')),
  assigned_to UUID REFERENCES core_profiles(user_id) ON DELETE SET NULL,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  negocio_id UUID REFERENCES negocios(id) ON DELETE SET NULL,
  tags TEXT[] DEFAULT '{}',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_conversations_instance_id ON chat_conversations(instance_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_contact_phone ON chat_conversations(contact_phone);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_assigned_to ON chat_conversations(assigned_to);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_status ON chat_conversations(status);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_updated_at ON chat_conversations(updated_at DESC);

COMMENT ON TABLE chat_conversations IS 'Conversas do WhatsApp/chat gerenciadas pelo sistema';

-- ==========================================
-- 2. TABELA: CHAT_CONVERSATIONS_MESSAGES
-- Mensagens das conversas
-- ==========================================

CREATE TABLE IF NOT EXISTS chat_conversations_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  whatsapp_message_id TEXT NOT NULL UNIQUE,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'audio', 'video', 'document', 'sticker', 'location')),
  content TEXT,
  media_url TEXT,
  is_from_me BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read', 'failed')),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_id ON chat_conversations_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_conversations_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_is_from_me ON chat_conversations_messages(is_from_me);

COMMENT ON TABLE chat_conversations_messages IS 'Mensagens das conversas do WhatsApp';

-- ==========================================
-- 3. TABELA: WHATSAPP_INSTANCES
-- Instâncias WhatsApp conectadas
-- ==========================================

CREATE TABLE IF NOT EXISTS whatsapp_instances (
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

CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_status ON whatsapp_instances(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_is_active ON whatsapp_instances(is_active);

COMMENT ON TABLE whatsapp_instances IS 'Instâncias do WhatsApp Evolution API conectadas ao sistema';

-- ==========================================
-- 4. TABELA: WHATSAPP_SELLER_ASSIGNMENTS
-- Atribuição de vendedores a instâncias
-- ==========================================

CREATE TABLE IF NOT EXISTS whatsapp_seller_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID NOT NULL REFERENCES whatsapp_instances(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES core_profiles(user_id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(instance_id, seller_id)
);

CREATE INDEX IF NOT EXISTS idx_seller_assignments_instance_id ON whatsapp_seller_assignments(instance_id);
CREATE INDEX IF NOT EXISTS idx_seller_assignments_seller_id ON whatsapp_seller_assignments(seller_id);

COMMENT ON TABLE whatsapp_seller_assignments IS 'Atribuição de vendedores a instâncias WhatsApp';

-- ==========================================
-- 5. TABELA: CONVERSATION_LOGS
-- Logs de ações em conversas
-- ==========================================

CREATE TABLE IF NOT EXISTS conversation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('assigned', 'transferred', 'resolved', 'reopened', 'tagged', 'note')),
  description TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversation_logs_conversation_id ON conversation_logs(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_action_type ON conversation_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_conversation_logs_created_at ON conversation_logs(created_at DESC);

COMMENT ON TABLE conversation_logs IS 'Histórico de ações realizadas em conversas';

-- ==========================================
-- FIM DO SCHEMA ATENDIMENTO
-- ==========================================



