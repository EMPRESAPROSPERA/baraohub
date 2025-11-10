-- ==========================================
-- ATENDIMENTO - N8N SETUP TRACKING
-- Rastreamento do processo de setup de instâncias via N8N
-- Dependências: 001_atendimento_schema.sql
-- ==========================================

-- ==========================================
-- 1. TABELA: mod_comercial_atendimento_whatsapp_n8n_setup
-- Processo de setup Evolution via N8N (6 etapas)
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_n8n_setup (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  company_id UUID NOT NULL,
  
  -- Etapa 1: Criar Instância
  step_create_status TEXT DEFAULT 'pending',
  step_create_data JSONB DEFAULT '{}'::jsonb,
  step_create_completed_at TIMESTAMPTZ,
  step_create_error TEXT,
  
  -- Etapa 2: Conectar Instância (QR Code)
  step_connect_status TEXT DEFAULT 'pending' CHECK (step_connect_status IN ('pending', 'processing', 'completed', 'failed')),
  step_connect_data JSONB DEFAULT '{}'::jsonb,
  step_connect_qr_code TEXT,
  step_connect_completed_at TIMESTAMPTZ,
  step_connect_error TEXT,
  
  -- Etapa 3: Configurar Settings
  step_settings_status TEXT DEFAULT 'pending' CHECK (step_settings_status IN ('pending', 'processing', 'completed', 'failed')),
  step_settings_data JSONB DEFAULT '{}'::jsonb,
  step_settings_completed_at TIMESTAMPTZ,
  step_settings_error TEXT,
  
  -- Etapa 4: Configurar Webhooks Evolution
  step_webhooks_status TEXT DEFAULT 'pending' CHECK (step_webhooks_status IN ('pending', 'processing', 'completed', 'failed')),
  step_webhooks_data JSONB DEFAULT '{}'::jsonb,
  step_webhooks_completed_at TIMESTAMPTZ,
  step_webhooks_error TEXT,
  
  -- Etapa 5: Importar Contatos
  step_contacts_status TEXT DEFAULT 'pending' CHECK (step_contacts_status IN ('pending', 'processing', 'completed', 'failed')),
  step_contacts_data JSONB DEFAULT '{}'::jsonb,
  step_contacts_total INTEGER DEFAULT 0,
  step_contacts_imported INTEGER DEFAULT 0,
  step_contacts_completed_at TIMESTAMPTZ,
  step_contacts_error TEXT,
  
  -- Etapa 6: Importar Mensagens
  step_messages_status TEXT DEFAULT 'pending' CHECK (step_messages_status IN ('pending', 'processing', 'completed', 'failed')),
  step_messages_data JSONB DEFAULT '{}'::jsonb,
  step_messages_total INTEGER DEFAULT 0,
  step_messages_imported INTEGER DEFAULT 0,
  step_messages_completed_at TIMESTAMPTZ,
  step_messages_error TEXT,
  
  -- Controle geral
  overall_status TEXT DEFAULT 'in_progress' CHECK (overall_status IN ('not_started', 'in_progress', 'completed', 'failed')),
  n8n_webhook_url TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  
  UNIQUE(instance_id)
);

CREATE INDEX IF NOT EXISTS idx_n8n_setup_instance_id ON mod_comercial_atendimento_whatsapp_n8n_setup(instance_id);
CREATE INDEX IF NOT EXISTS idx_n8n_setup_company_id ON mod_comercial_atendimento_whatsapp_n8n_setup(company_id);
CREATE INDEX IF NOT EXISTS idx_n8n_setup_overall_status ON mod_comercial_atendimento_whatsapp_n8n_setup(overall_status);
CREATE INDEX IF NOT EXISTS idx_n8n_setup_created_by ON mod_comercial_atendimento_whatsapp_n8n_setup(created_by);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_n8n_setup IS 'Rastreamento do processo de setup de instâncias Evolution via N8N';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.step_create_data IS 'Dados da etapa de criação: Campos do sistema (instance_name, company_id, etc) e campos da Evolution API com prefixo ev_ (ev_instance_id, ev_hash, ev_integration, ev_status, ev_webhook_wa_business, ev_access_token_wa_business, ev_settings, ev_webhook, ev_websocket, ev_rabbitmq, ev_nats, ev_sqs)';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.step_connect_data IS 'Dados da etapa de conexão (qr_code, status, phone_number)';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.step_settings_data IS 'Dados das configurações aplicadas';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.step_webhooks_data IS 'URLs e configurações de webhooks';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.step_contacts_data IS 'Detalhes da importação de contatos';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.step_messages_data IS 'Detalhes da importação de mensagens';

-- ==========================================
-- 2. TABELA: mod_comercial_atendimento_whatsapp_n8n_logs
-- Logs detalhados de todas as chamadas ao N8N
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_atendimento_whatsapp_n8n_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setup_id UUID REFERENCES mod_comercial_atendimento_whatsapp_n8n_setup(id) ON DELETE CASCADE,
  instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages')),
  request_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  response_payload JSONB DEFAULT '{}'::jsonb,
  status_code INTEGER,
  success BOOLEAN DEFAULT false,
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_n8n_logs_setup_id ON mod_comercial_atendimento_whatsapp_n8n_logs(setup_id);
CREATE INDEX IF NOT EXISTS idx_n8n_logs_instance_id ON mod_comercial_atendimento_whatsapp_n8n_logs(instance_id);
CREATE INDEX IF NOT EXISTS idx_n8n_logs_action_type ON mod_comercial_atendimento_whatsapp_n8n_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_n8n_logs_created_at ON mod_comercial_atendimento_whatsapp_n8n_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_n8n_logs_success ON mod_comercial_atendimento_whatsapp_n8n_logs(success);

COMMENT ON TABLE mod_comercial_atendimento_whatsapp_n8n_logs IS 'Logs detalhados de todas as chamadas ao webhook N8N';

-- ==========================================
-- 3. FUNÇÃO: Atualizar updated_at automaticamente
-- ==========================================

CREATE OR REPLACE FUNCTION update_n8n_setup_updated_at()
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

CREATE TRIGGER trigger_update_n8n_setup_updated_at
BEFORE UPDATE ON mod_comercial_atendimento_whatsapp_n8n_setup
FOR EACH ROW
EXECUTE FUNCTION update_n8n_setup_updated_at();

-- ==========================================
-- 4. CHECK CONSTRAINTS para validação de status
-- ==========================================

ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup
ADD CONSTRAINT check_step_create_status CHECK (step_create_status IN ('pending', 'processing', 'completed', 'failed')),
ADD CONSTRAINT check_step_connect_status CHECK (step_connect_status IN ('pending', 'processing', 'completed', 'failed')),
ADD CONSTRAINT check_step_settings_status CHECK (step_settings_status IN ('pending', 'processing', 'completed', 'failed')),
ADD CONSTRAINT check_step_webhooks_status CHECK (step_webhooks_status IN ('pending', 'processing', 'completed', 'failed')),
ADD CONSTRAINT check_step_contacts_status CHECK (step_contacts_status IN ('pending', 'processing', 'completed', 'failed')),
ADD CONSTRAINT check_step_messages_status CHECK (step_messages_status IN ('pending', 'processing', 'completed', 'failed')),
ADD CONSTRAINT check_overall_status CHECK (overall_status IN ('not_started', 'in_progress', 'completed', 'failed'));

ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_logs
ADD CONSTRAINT check_action_type CHECK (action_type IN ('create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages'));

-- ==========================================
-- FIM DO SETUP N8N TRACKING
-- ==========================================

