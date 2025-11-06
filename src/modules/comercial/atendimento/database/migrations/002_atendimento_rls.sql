-- ==========================================
-- ATENDIMENTO ROW LEVEL SECURITY POLICIES
-- Controle de acesso aos dados
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE mod_comercial_atendimento_chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_whatsapp_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_whatsapp_seller_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_conversation_logs ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. mod_comercial_atendimento_chat_conversations POLICIES
-- ==========================================

-- SELECT: Ver conversas atribuídas a si ou todas se for admin
DROP POLICY IF EXISTS "Users view assigned conversations" ON mod_comercial_atendimento_chat_conversations;
CREATE POLICY "Users view assigned conversations" ON mod_comercial_atendimento_chat_conversations
  FOR SELECT
  USING (
    auth.uid() = assigned_to
    OR is_admin()
    OR assigned_to IS NULL
  );

-- INSERT/UPDATE/DELETE: Atualizar conversas atribuídas
DROP POLICY IF EXISTS "Users manage conversations" ON mod_comercial_atendimento_chat_conversations;
CREATE POLICY "Users manage conversations" ON mod_comercial_atendimento_chat_conversations
  FOR ALL
  USING (
    auth.uid() = assigned_to
    OR is_admin()
    OR assigned_to IS NULL
  )
  WITH CHECK (auth.uid() = assigned_to OR is_admin());

-- ==========================================
-- 3. mod_comercial_atendimento_chat_conversations_messages POLICIES
-- ==========================================

-- SELECT: Ver mensagens de conversas que pode acessar
DROP POLICY IF EXISTS "Users view conversation messages" ON mod_comercial_atendimento_chat_conversations_messages;
CREATE POLICY "Users view conversation messages" ON mod_comercial_atendimento_chat_conversations_messages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM mod_comercial_atendimento_chat_conversations
      WHERE mod_comercial_atendimento_chat_conversations.id = mod_comercial_atendimento_chat_conversations_messages.conversation_id
      AND (
        mod_comercial_atendimento_chat_conversations.assigned_to = auth.uid()
        OR is_admin()
        OR mod_comercial_atendimento_chat_conversations.assigned_to IS NULL
      )
    )
  );

-- INSERT: Criar mensagens
DROP POLICY IF EXISTS "Users create messages" ON mod_comercial_atendimento_chat_conversations_messages;
CREATE POLICY "Users create messages" ON mod_comercial_atendimento_chat_conversations_messages
  FOR INSERT
  WITH CHECK (true); -- Permitir criação (webhook cria mensagens)

-- ==========================================
-- 4. mod_comercial_atendimento_whatsapp_instances POLICIES
-- ==========================================

-- SELECT: Ver todas as instâncias ativas
DROP POLICY IF EXISTS "Users view instances" ON mod_comercial_atendimento_whatsapp_instances;
CREATE POLICY "Users view instances" ON mod_comercial_atendimento_whatsapp_instances
  FOR SELECT
  USING (is_active = true OR is_admin());

-- INSERT/UPDATE/DELETE: Apenas admins
DROP POLICY IF EXISTS "Admins manage instances" ON mod_comercial_atendimento_whatsapp_instances;
CREATE POLICY "Admins manage instances" ON mod_comercial_atendimento_whatsapp_instances
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ==========================================
-- 5. mod_comercial_atendimento_whatsapp_seller_assignments POLICIES
-- ==========================================

-- Ver próprias atribuições ou todas se admin
DROP POLICY IF EXISTS "Users view assignments" ON mod_comercial_atendimento_whatsapp_seller_assignments;
CREATE POLICY "Users view assignments" ON mod_comercial_atendimento_whatsapp_seller_assignments
  FOR SELECT
  USING (
    auth.uid() = seller_id
    OR is_admin()
  );

-- Apenas admins gerenciam atribuições
DROP POLICY IF EXISTS "Admins manage assignments" ON mod_comercial_atendimento_whatsapp_seller_assignments;
CREATE POLICY "Admins manage assignments" ON mod_comercial_atendimento_whatsapp_seller_assignments
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ==========================================
-- 6. mod_comercial_atendimento_conversation_logs POLICIES
-- ==========================================

-- Ver logs de conversas que pode acessar
DROP POLICY IF EXISTS "Users view conversation logs" ON mod_comercial_atendimento_conversation_logs;
CREATE POLICY "Users view conversation logs" ON mod_comercial_atendimento_conversation_logs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM mod_comercial_atendimento_chat_conversations
      WHERE mod_comercial_atendimento_chat_conversations.id = mod_comercial_atendimento_conversation_logs.conversation_id
      AND (
        mod_comercial_atendimento_chat_conversations.assigned_to = auth.uid()
        OR is_admin()
      )
    )
  );

-- Criar logs
DROP POLICY IF EXISTS "Users create logs" ON mod_comercial_atendimento_conversation_logs;
CREATE POLICY "Users create logs" ON mod_comercial_atendimento_conversation_logs
  FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- ==========================================
-- FIM DAS RLS POLICIES ATENDIMENTO
-- ==========================================



