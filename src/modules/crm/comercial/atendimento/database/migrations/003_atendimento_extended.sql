-- ==========================================
-- ATENDIMENTO - TABELAS ESTENDIDAS
-- Tabelas críticas para funcionalidades avançadas
-- Dependências: 001_atendimento_schema.sql
-- ==========================================

-- ==========================================
-- 1. TABELA: mod_comercial_atendimento_whatsapp_integrations
-- Configurações de integração WhatsApp
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  instance_name TEXT UNIQUE,
  api_url TEXT,
  api_key TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  conv_owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_integrations_user_id ON mod_comercial_atendimento_whatsapp_integrations(user_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_integrations_is_active ON mod_comercial_atendimento_whatsapp_integrations(is_active);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_integrations IS 'Configurações de integração com WhatsApp Evolution API';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_integrations.conv_owner_id IS 'ID do usuário dono padrão de conversas desta integração';

-- ==========================================
-- 2. TABELA: mod_comercial_atendimento_clients
-- Clientes/Leads do sistema
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  document TEXT, -- CPF ou CNPJ
  phone TEXT,
  pf BOOLEAN DEFAULT false, -- Pessoa Física
  pj BOOLEAN DEFAULT false, -- Pessoa Jurídica
  tags TEXT[] DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clients_user_id ON mod_comercial_atendimento_clients(user_id);
CREATE INDEX IF NOT EXISTS idx_clients_phone ON mod_comercial_atendimento_clients(phone);
CREATE INDEX IF NOT EXISTS idx_clients_email ON mod_comercial_atendimento_clients(email);
CREATE INDEX IF NOT EXISTS idx_clients_document ON mod_comercial_atendimento_clients(document);

COMMENT ON TABLE mod_comercial_atendimento_clients IS 'Clientes e leads do sistema de atendimento';
COMMENT ON COLUMN mod_comercial_atendimento_clients.pf IS 'Indica se é Pessoa Física';
COMMENT ON COLUMN mod_comercial_atendimento_clients.pj IS 'Indica se é Pessoa Jurídica';

-- ==========================================
-- 3. TABELA: mod_comercial_atendimento_conversation_channels
-- Canais de conversação disponíveis
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_conversation_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  channel_type TEXT CHECK (channel_type IN ('whatsapp', 'email', 'chat', 'sms', 'voice')),
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  config JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversation_channels_is_active ON mod_comercial_atendimento_conversation_channels(is_active);
CREATE INDEX IF NOT EXISTS idx_conversation_channels_channel_type ON mod_comercial_atendimento_conversation_channels(channel_type);

COMMENT ON TABLE mod_comercial_atendimento_conversation_channels IS 'Canais de comunicação disponíveis no sistema';
COMMENT ON COLUMN mod_comercial_atendimento_conversation_channels.config IS 'Configurações específicas do canal em JSON';

-- ==========================================
-- 4. TABELA: mod_comercial_atendimento_client_profiles
-- Perfis detalhados de clientes
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_client_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  document TEXT,
  tags TEXT[] DEFAULT '{}',
  notes TEXT,
  first_contact TIMESTAMPTZ DEFAULT NOW(),
  last_contact TIMESTAMPTZ DEFAULT NOW(),
  total_conversations INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_profiles_user_id ON mod_comercial_atendimento_client_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_client_profiles_phone ON mod_comercial_atendimento_client_profiles(phone);
CREATE INDEX IF NOT EXISTS idx_client_profiles_email ON mod_comercial_atendimento_client_profiles(email);
CREATE INDEX IF NOT EXISTS idx_client_profiles_last_contact ON mod_comercial_atendimento_client_profiles(last_contact DESC);

COMMENT ON TABLE mod_comercial_atendimento_client_profiles IS 'Perfis detalhados de clientes com histórico de contatos';
COMMENT ON COLUMN mod_comercial_atendimento_client_profiles.total_conversations IS 'Contador de conversas com este cliente';
COMMENT ON COLUMN mod_comercial_atendimento_client_profiles.last_contact IS 'Data do último contato com o cliente';

-- ==========================================
-- 5. ATUALIZAR mod_comercial_atendimento_chat_conversations COM client_id
-- ==========================================

-- Adicionar coluna client_id se não existir
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_chat_conversations' 
    AND column_name = 'client_id'
  ) THEN
    ALTER TABLE mod_comercial_atendimento_chat_conversations ADD COLUMN client_id UUID REFERENCES mod_comercial_atendimento_clients(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_chat_conversations_client_id ON mod_comercial_atendimento_chat_conversations(client_id);
  END IF;
END $$;

-- ==========================================
-- FIM DAS TABELAS ESTENDIDAS
-- ==========================================

