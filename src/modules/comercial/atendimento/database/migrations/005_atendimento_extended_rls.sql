-- ==========================================
-- ATENDIMENTO - RLS PARA TABELAS ESTENDIDAS
-- Segurança para tabelas adicionais
-- Dependências: 003_atendimento_extended.sql, 004_atendimento_optional.sql
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE mod_comercial_atendimento_whatsapp_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_conversation_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_client_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_whatsapp_import_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_whatsapp_import_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_whatsapp_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_conversation_participants ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. mod_comercial_atendimento_whatsapp_integrations POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view integrations" ON mod_comercial_atendimento_whatsapp_integrations;
CREATE POLICY "Users view integrations" ON mod_comercial_atendimento_whatsapp_integrations
  FOR SELECT
  USING (is_active = true OR auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Admins manage integrations" ON mod_comercial_atendimento_whatsapp_integrations;
CREATE POLICY "Admins manage integrations" ON mod_comercial_atendimento_whatsapp_integrations
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ==========================================
-- 3. mod_comercial_atendimento_clients POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view own mod_comercial_atendimento_clients" ON mod_comercial_atendimento_clients;
CREATE POLICY "Users view own mod_comercial_atendimento_clients" ON mod_comercial_atendimento_clients
  FOR SELECT
  USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Users create mod_comercial_atendimento_clients" ON mod_comercial_atendimento_clients;
CREATE POLICY "Users create mod_comercial_atendimento_clients" ON mod_comercial_atendimento_clients
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own mod_comercial_atendimento_clients" ON mod_comercial_atendimento_clients;
CREATE POLICY "Users manage own mod_comercial_atendimento_clients" ON mod_comercial_atendimento_clients
  FOR UPDATE
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 4. mod_comercial_atendimento_conversation_channels POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view active channels" ON mod_comercial_atendimento_conversation_channels;
CREATE POLICY "Users view active channels" ON mod_comercial_atendimento_conversation_channels
  FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins manage channels" ON mod_comercial_atendimento_conversation_channels;
CREATE POLICY "Admins manage channels" ON mod_comercial_atendimento_conversation_channels
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ==========================================
-- 5. mod_comercial_atendimento_client_profiles POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view own client profiles" ON mod_comercial_atendimento_client_profiles;
CREATE POLICY "Users view own client profiles" ON mod_comercial_atendimento_client_profiles
  FOR SELECT
  USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Users manage client profiles" ON mod_comercial_atendimento_client_profiles;
CREATE POLICY "Users manage client profiles" ON mod_comercial_atendimento_client_profiles
  FOR ALL
  USING (auth.uid() = user_id OR is_admin())
  WITH CHECK (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 6. mod_comercial_atendimento_whatsapp_import_logs POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view import logs" ON mod_comercial_atendimento_whatsapp_import_logs;
CREATE POLICY "Users view import logs" ON mod_comercial_atendimento_whatsapp_import_logs
  FOR SELECT
  USING (auth.uid() = created_by OR is_admin());

DROP POLICY IF EXISTS "Users create import logs" ON mod_comercial_atendimento_whatsapp_import_logs;
CREATE POLICY "Users create import logs" ON mod_comercial_atendimento_whatsapp_import_logs
  FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- ==========================================
-- 7. mod_comercial_atendimento_whatsapp_import_settings POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Admins manage import settings" ON mod_comercial_atendimento_whatsapp_import_settings;
CREATE POLICY "Admins manage import settings" ON mod_comercial_atendimento_whatsapp_import_settings
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ==========================================
-- 8. mod_comercial_atendimento_whatsapp_metrics POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view own metrics" ON mod_comercial_atendimento_whatsapp_metrics;
CREATE POLICY "Users view own metrics" ON mod_comercial_atendimento_whatsapp_metrics
  FOR SELECT
  USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "System creates metrics" ON mod_comercial_atendimento_whatsapp_metrics;
CREATE POLICY "System creates metrics" ON mod_comercial_atendimento_whatsapp_metrics
  FOR INSERT
  WITH CHECK (true); -- Permitir criação automática pelo sistema

-- ==========================================
-- 9. mod_comercial_atendimento_conversation_participants POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view participants" ON mod_comercial_atendimento_conversation_participants;
CREATE POLICY "Users view participants" ON mod_comercial_atendimento_conversation_participants
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM mod_comercial_atendimento_chat_conversations
      WHERE mod_comercial_atendimento_chat_conversations.id = mod_comercial_atendimento_conversation_participants.conversation_id
      AND (mod_comercial_atendimento_chat_conversations.assigned_to = auth.uid() OR is_admin())
    )
  );

DROP POLICY IF EXISTS "Users manage participants" ON mod_comercial_atendimento_conversation_participants;
CREATE POLICY "Users manage participants" ON mod_comercial_atendimento_conversation_participants
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ==========================================
-- FIM DAS RLS POLICIES ESTENDIDAS
-- ==========================================



