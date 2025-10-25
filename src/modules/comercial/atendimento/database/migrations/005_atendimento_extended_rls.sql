-- ==========================================
-- ATENDIMENTO - RLS PARA TABELAS ESTENDIDAS
-- Segurança para tabelas adicionais
-- Dependências: 003_atendimento_extended.sql, 004_atendimento_optional.sql
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE whatsapp_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_import_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_import_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_participants ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. WHATSAPP_INTEGRATIONS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view integrations" ON whatsapp_integrations;
CREATE POLICY "Users view integrations" ON whatsapp_integrations
  FOR SELECT
  USING (is_active = true OR auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Admins manage integrations" ON whatsapp_integrations;
CREATE POLICY "Admins manage integrations" ON whatsapp_integrations
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ==========================================
-- 3. CLIENTS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view own clients" ON clients;
CREATE POLICY "Users view own clients" ON clients
  FOR SELECT
  USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Users create clients" ON clients;
CREATE POLICY "Users create clients" ON clients
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own clients" ON clients;
CREATE POLICY "Users manage own clients" ON clients
  FOR UPDATE
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 4. CONVERSATION_CHANNELS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view active channels" ON conversation_channels;
CREATE POLICY "Users view active channels" ON conversation_channels
  FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins manage channels" ON conversation_channels;
CREATE POLICY "Admins manage channels" ON conversation_channels
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ==========================================
-- 5. CLIENT_PROFILES POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view own client profiles" ON client_profiles;
CREATE POLICY "Users view own client profiles" ON client_profiles
  FOR SELECT
  USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Users manage client profiles" ON client_profiles;
CREATE POLICY "Users manage client profiles" ON client_profiles
  FOR ALL
  USING (auth.uid() = user_id OR is_admin())
  WITH CHECK (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 6. WHATSAPP_IMPORT_LOGS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view import logs" ON whatsapp_import_logs;
CREATE POLICY "Users view import logs" ON whatsapp_import_logs
  FOR SELECT
  USING (auth.uid() = created_by OR is_admin());

DROP POLICY IF EXISTS "Users create import logs" ON whatsapp_import_logs;
CREATE POLICY "Users create import logs" ON whatsapp_import_logs
  FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- ==========================================
-- 7. WHATSAPP_IMPORT_SETTINGS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Admins manage import settings" ON whatsapp_import_settings;
CREATE POLICY "Admins manage import settings" ON whatsapp_import_settings
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ==========================================
-- 8. WHATSAPP_METRICS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view own metrics" ON whatsapp_metrics;
CREATE POLICY "Users view own metrics" ON whatsapp_metrics
  FOR SELECT
  USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "System creates metrics" ON whatsapp_metrics;
CREATE POLICY "System creates metrics" ON whatsapp_metrics
  FOR INSERT
  WITH CHECK (true); -- Permitir criação automática pelo sistema

-- ==========================================
-- 9. CONVERSATION_PARTICIPANTS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view participants" ON conversation_participants;
CREATE POLICY "Users view participants" ON conversation_participants
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM chat_conversations
      WHERE chat_conversations.id = conversation_participants.conversation_id
      AND (chat_conversations.assigned_to = auth.uid() OR is_admin())
    )
  );

DROP POLICY IF EXISTS "Users manage participants" ON conversation_participants;
CREATE POLICY "Users manage participants" ON conversation_participants
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ==========================================
-- FIM DAS RLS POLICIES ESTENDIDAS
-- ==========================================



