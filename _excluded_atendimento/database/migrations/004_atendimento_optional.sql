-- ==========================================
-- ATENDIMENTO - TABELAS OPCIONAIS
-- Funcionalidades avançadas de importação e métricas
-- Dependências: 001_atendimento_schema.sql
-- ==========================================

-- ==========================================
-- 1. TABELA: mod_comercial_atendimento_whatsapp_import_logs
-- Logs de importação de histórico WhatsApp
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_import_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  import_type TEXT CHECK (import_type IN ('messages', 'contacts', 'media', 'full')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  total_items INTEGER DEFAULT 0,
  processed_items INTEGER DEFAULT 0,
  failed_items INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_import_logs_instance_id ON mod_comercial_atendimento_whatsapp_import_logs(instance_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_import_logs_status ON mod_comercial_atendimento_whatsapp_import_logs(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_import_logs_created_at ON mod_comercial_atendimento_whatsapp_import_logs(created_at DESC);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_import_logs IS 'Histórico de importações de dados do WhatsApp';

-- ==========================================
-- 2. TABELA: mod_comercial_atendimento_whatsapp_import_settings
-- Configurações de importação de WhatsApp
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_import_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  auto_import_enabled BOOLEAN DEFAULT false,
  import_interval_hours INTEGER DEFAULT 24,
  import_limit INTEGER DEFAULT 1000,
  import_media BOOLEAN DEFAULT true,
  last_import_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(instance_id)
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_import_settings_instance_id ON mod_comercial_atendimento_whatsapp_import_settings(instance_id);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_import_settings IS 'Configurações de importação automática por instância';

-- ==========================================
-- 3. TABELA: mod_comercial_atendimento_whatsapp_metrics
-- Métricas de atendimento WhatsApp
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  metric_date DATE NOT NULL,
  total_conversations INTEGER DEFAULT 0,
  active_conversations INTEGER DEFAULT 0,
  resolved_conversations INTEGER DEFAULT 0,
  messages_sent INTEGER DEFAULT 0,
  messages_received INTEGER DEFAULT 0,
  average_response_time_minutes INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(instance_id, user_id, metric_date)
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_metrics_instance_id ON mod_comercial_atendimento_whatsapp_metrics(instance_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_metrics_user_id ON mod_comercial_atendimento_whatsapp_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_metrics_date ON mod_comercial_atendimento_whatsapp_metrics(metric_date DESC);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_metrics IS 'Métricas diárias de atendimento por instância e usuário';

-- ==========================================
-- 4. TABELA: mod_comercial_atendimento_conversation_participants
-- Participantes de conversas (conversas em grupo)
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_conversation_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES mod_comercial_atendimento_chat_conversations(id) ON DELETE CASCADE,
  participant_phone TEXT NOT NULL,
  participant_name TEXT,
  participant_role TEXT DEFAULT 'member' CHECK (participant_role IN ('admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  left_at TIMESTAMPTZ,
  
  UNIQUE(conversation_id, participant_phone)
);

CREATE INDEX IF NOT EXISTS idx_conversation_participants_conversation_id ON mod_comercial_atendimento_conversation_participants(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_phone ON mod_comercial_atendimento_conversation_participants(participant_phone);

COMMENT ON TABLE mod_comercial_atendimento_conversation_participants IS 'Participantes de conversas em grupo';

-- ==========================================
-- FIM DAS TABELAS OPCIONAIS
-- ==========================================



