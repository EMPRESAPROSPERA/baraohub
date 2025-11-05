-- ==========================================
-- ATENDIMENTO - EXTENDED FIELDS FOR MESSAGES
-- Adiciona campos detalhados para mensagens importadas via N8N
-- ==========================================

-- Adicionar campos estendidos na tabela de mensagens
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages
  -- IDs e identificadores
  ADD COLUMN IF NOT EXISTS instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS wa_timestamp NUMERIC, -- Timestamp Unix do WhatsApp (aceita decimais)
  ADD COLUMN IF NOT EXISTS ts_message TIMESTAMPTZ, -- Data/hora da mensagem normalizada
  ADD COLUMN IF NOT EXISTS ts_read TIMESTAMPTZ, -- Data/hora de leitura (se aplicável)
  
  -- Remetente
  ADD COLUMN IF NOT EXISTS sender_type TEXT CHECK (sender_type IN ('agent', 'client')),
  ADD COLUMN IF NOT EXISTS sender_name TEXT,
  ADD COLUMN IF NOT EXISTS sender_is_agent BOOLEAN DEFAULT false,
  
  -- Mídia
  ADD COLUMN IF NOT EXISTS media_type TEXT, -- 'image', 'video', 'audio', 'document', etc.
  ADD COLUMN IF NOT EXISTS media_has BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS media_size BIGINT,
  ADD COLUMN IF NOT EXISTS media_filename TEXT,
  ADD COLUMN IF NOT EXISTS media_key TEXT, -- Chave de criptografia da mídia
  ADD COLUMN IF NOT EXISTS media_mimetype TEXT,
  ADD COLUMN IF NOT EXISTS media_width INTEGER,
  ADD COLUMN IF NOT EXISTS media_height INTEGER,
  ADD COLUMN IF NOT EXISTS media_duration INTEGER, -- Duração em segundos (vídeo/áudio)
  ADD COLUMN IF NOT EXISTS media_thumbnail TEXT, -- Base64 da thumbnail
  ADD COLUMN IF NOT EXISTS media_decrypted_url TEXT, -- URL descriptografada (se processada)
  ADD COLUMN IF NOT EXISTS media_is_decrypted BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS msg_attachments JSONB, -- Metadados completos da mídia
  
  -- Entrega
  ADD COLUMN IF NOT EXISTS delivery_channel TEXT DEFAULT 'whatsapp',
  ADD COLUMN IF NOT EXISTS delivery_status TEXT, -- 'sent', 'delivered', 'read', 'received'
  ADD COLUMN IF NOT EXISTS delivery_is_read BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS delivery_is_delivered BOOLEAN DEFAULT false,
  
  -- Interações
  ADD COLUMN IF NOT EXISTS interaction_reply_to TEXT, -- ID da mensagem que está sendo respondida
  ADD COLUMN IF NOT EXISTS interaction_reply_context JSONB, -- Contexto completo da resposta
  ADD COLUMN IF NOT EXISTS interaction_is_forwarded BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS interaction_forward_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS interaction_reactions JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS interaction_mentions JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS interaction_location JSONB, -- Dados de localização (se aplicável)
  ADD COLUMN IF NOT EXISTS interaction_contact_info JSONB, -- Dados de contato compartilhado (se aplicável)
  
  -- Criptografia e contexto
  ADD COLUMN IF NOT EXISTS crypto_metadata JSONB, -- Metadados de criptografia/contexto do WhatsApp
  
  -- Campos de controle
  ADD COLUMN IF NOT EXISTS import_source TEXT DEFAULT 'n8n_batch' CHECK (import_source IN ('n8n_batch', 'webhook_realtime', 'manual', 'migration')),
  ADD COLUMN IF NOT EXISTS import_batch_id TEXT, -- ID do lote de importação
  ADD COLUMN IF NOT EXISTS import_page_number INTEGER, -- Número da página de origem
  ADD COLUMN IF NOT EXISTS import_page_total INTEGER -- Total de páginas
;

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_messages_instance_id ON mod_comercial_atendimento_chat_conversations_messages(instance_id);
CREATE INDEX IF NOT EXISTS idx_messages_wa_timestamp ON mod_comercial_atendimento_chat_conversations_messages(wa_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_messages_ts_message ON mod_comercial_atendimento_chat_conversations_messages(ts_message DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender_type ON mod_comercial_atendimento_chat_conversations_messages(sender_type);
CREATE INDEX IF NOT EXISTS idx_messages_media_type ON mod_comercial_atendimento_chat_conversations_messages(media_type) WHERE media_has = true;
CREATE INDEX IF NOT EXISTS idx_messages_delivery_status ON mod_comercial_atendimento_chat_conversations_messages(delivery_status);
CREATE INDEX IF NOT EXISTS idx_messages_import_batch ON mod_comercial_atendimento_chat_conversations_messages(import_batch_id) WHERE import_batch_id IS NOT NULL;

-- Comentários
COMMENT ON COLUMN mod_comercial_atendimento_chat_conversations_messages.instance_id IS 'Instância WhatsApp de origem da mensagem';
COMMENT ON COLUMN mod_comercial_atendimento_chat_conversations_messages.wa_timestamp IS 'Timestamp Unix original do WhatsApp (milissegundos)';
COMMENT ON COLUMN mod_comercial_atendimento_chat_conversations_messages.crypto_metadata IS 'Metadados de criptografia e contexto do WhatsApp (deviceListMetadata, messageContextInfo, etc)';
COMMENT ON COLUMN mod_comercial_atendimento_chat_conversations_messages.msg_attachments IS 'Anexos da mensagem (directPath, fileSha256, fileEncSha256, mediaKey, etc)';
COMMENT ON COLUMN mod_comercial_atendimento_chat_conversations_messages.import_batch_id IS 'ID único do lote de importação (UUID gerado pelo N8N)';
COMMENT ON COLUMN mod_comercial_atendimento_chat_conversations_messages.import_page_number IS 'Número da página na paginação da API Evolution (1 a N)';

