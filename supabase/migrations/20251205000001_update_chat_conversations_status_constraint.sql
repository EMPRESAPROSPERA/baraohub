-- ==========================================
-- Migração: Atualizar constraint de status para incluir 'pending'
-- Tabela: mod_comercial_atendimento_chat_conversations
-- ==========================================
-- 
-- Objetivo: Permitir status 'pending' para conversas na fila
-- Status permitidos: 'pending', 'active', 'resolved', 'archived'
-- ==========================================

-- 1. Remover constraint antiga (se existir)
ALTER TABLE public.mod_comercial_atendimento_chat_conversations
  DROP CONSTRAINT IF EXISTS mod_comercial_atendimento_chat_conversations_status_check;

-- 2. Adicionar nova constraint com 'pending' e 'assigned' incluídos
ALTER TABLE public.mod_comercial_atendimento_chat_conversations
  ADD CONSTRAINT mod_comercial_atendimento_chat_conversations_status_check 
  CHECK (status IN ('pending', 'active', 'assigned', 'resolved', 'archived'));

-- 3. Atualizar default para 'pending' (conversas novas começam na fila)
ALTER TABLE public.mod_comercial_atendimento_chat_conversations
  ALTER COLUMN status SET DEFAULT 'pending';

COMMENT ON CONSTRAINT mod_comercial_atendimento_chat_conversations_status_check 
  ON public.mod_comercial_atendimento_chat_conversations IS 
  'Status permitidos: pending (fila), active (ativa), assigned (atribuída), resolved (resolvida), archived (arquivada)';

