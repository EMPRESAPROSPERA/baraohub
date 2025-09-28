-- Adicionar colunas para suporte a multimídia na tabela messages (se não existirem)
ALTER TABLE public.messages 
ADD COLUMN IF NOT EXISTS media_url TEXT,
ADD COLUMN IF NOT EXISTS audio_transcription TEXT;

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_messages_media ON public.messages(conversation_id, message_type);
CREATE INDEX IF NOT EXISTS idx_messages_transcription ON public.messages(conversation_id) WHERE audio_transcription IS NOT NULL;