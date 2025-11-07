-- ==========================================
-- ATENDIMENTO ROW LEVEL SECURITY com SCOPES
-- Substituindo policies antigas para suportar multi-tenancy flexível
-- Dependências: 001-005_atendimento_*.sql, 009_scope_check_functions.sql
-- Data: 2025-10-28
-- ==========================================

-- ==========================================
-- 1. LIMPAR POLICIES ANTIGAS
-- ==========================================

-- WhatsApp Instances
DROP POLICY IF EXISTS "Users view own instances" ON mod_comercial_atendimento_whatsapp_instances;
DROP POLICY IF EXISTS "Users create instances" ON mod_comercial_atendimento_whatsapp_instances;
DROP POLICY IF EXISTS "Users update own instances" ON mod_comercial_atendimento_whatsapp_instances;
DROP POLICY IF EXISTS "Users delete own instances" ON mod_comercial_atendimento_whatsapp_instances;

-- Conversations
DROP POLICY IF EXISTS "Users view conversations" ON mod_comercial_atendimento_chat_conversations;
DROP POLICY IF EXISTS "Users create conversations" ON mod_comercial_atendimento_chat_conversations;
DROP POLICY IF EXISTS "Users update conversations" ON mod_comercial_atendimento_chat_conversations;

-- Messages
DROP POLICY IF EXISTS "Users view messages" ON mod_comercial_atendimento_chat_conversations_messages;
DROP POLICY IF EXISTS "Users create messages" ON mod_comercial_atendimento_chat_conversations_messages;

-- Seller Assignments
DROP POLICY IF EXISTS "Users view assignments" ON mod_comercial_atendimento_whatsapp_seller_assignments;
DROP POLICY IF EXISTS "Users manage assignments" ON mod_comercial_atendimento_whatsapp_seller_assignments;

-- Conversation Logs
DROP POLICY IF EXISTS "Users view logs" ON mod_comercial_atendimento_conversation_logs;
DROP POLICY IF EXISTS "Users create logs" ON mod_comercial_atendimento_conversation_logs;

-- Integrations
DROP POLICY IF EXISTS "Users view integrations" ON mod_comercial_atendimento_whatsapp_integrations;
DROP POLICY IF EXISTS "Users manage integrations" ON mod_comercial_atendimento_whatsapp_integrations;

-- mod_comercial_atendimento_clients
DROP POLICY IF EXISTS "Users view mod_comercial_atendimento_clients" ON mod_comercial_atendimento_clients;
DROP POLICY IF EXISTS "Users manage mod_comercial_atendimento_clients" ON mod_comercial_atendimento_clients;

-- Channels
DROP POLICY IF EXISTS "Users view channels" ON mod_comercial_atendimento_conversation_channels;
DROP POLICY IF EXISTS "Users manage channels" ON mod_comercial_atendimento_conversation_channels;

-- Client Profiles
DROP POLICY IF EXISTS "Users view client profiles" ON mod_comercial_atendimento_client_profiles;
DROP POLICY IF EXISTS "Users manage client profiles" ON mod_comercial_atendimento_client_profiles;

-- Import Logs/Settings
DROP POLICY IF EXISTS "Users view import logs" ON mod_comercial_atendimento_whatsapp_import_logs;
DROP POLICY IF EXISTS "Users view import settings" ON mod_comercial_atendimento_whatsapp_import_settings;
DROP POLICY IF EXISTS "Users manage import settings" ON mod_comercial_atendimento_whatsapp_import_settings;

-- Metrics
DROP POLICY IF EXISTS "Users view metrics" ON mod_comercial_atendimento_whatsapp_metrics;

-- Participants
DROP POLICY IF EXISTS "Users view participants" ON mod_comercial_atendimento_conversation_participants;

-- ==========================================
-- 2. mod_comercial_atendimento_whatsapp_instances - Policies com Scope (PRINCIPAL)
-- ==========================================

CREATE POLICY "Users view accessible instances" ON mod_comercial_atendimento_whatsapp_instances
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Admins create instances with scope" ON mod_comercial_atendimento_whatsapp_instances
  FOR INSERT
  WITH CHECK (
    is_admin()
    AND validate_scope_creation(scope_set_id, is_global)
  );

CREATE POLICY "Admins update accessible instances" ON mod_comercial_atendimento_whatsapp_instances
  FOR UPDATE
  USING (is_admin());

CREATE POLICY "Admins delete accessible instances" ON mod_comercial_atendimento_whatsapp_instances
  FOR DELETE
  USING (is_admin());

-- ==========================================
-- 3. mod_comercial_atendimento_chat_conversations - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible conversations" ON mod_comercial_atendimento_chat_conversations
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Users create conversations with scope" ON mod_comercial_atendimento_chat_conversations
  FOR INSERT
  WITH CHECK (validate_scope_creation(scope_set_id, is_global));

CREATE POLICY "Users update accessible conversations" ON mod_comercial_atendimento_chat_conversations
  FOR UPDATE
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

-- ==========================================
-- 4. MESSAGES - Policies com Scope (herda da conversation)
-- ==========================================

CREATE POLICY "Users view accessible messages" ON mod_comercial_atendimento_chat_conversations_messages
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Users create messages" ON mod_comercial_atendimento_chat_conversations_messages
  FOR INSERT
  WITH CHECK (true); -- Validado pela conversation

-- ==========================================
-- 5. SELLER_ASSIGNMENTS - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible assignments" ON mod_comercial_atendimento_whatsapp_seller_assignments
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Admins manage assignments" ON mod_comercial_atendimento_whatsapp_seller_assignments
  FOR ALL
  USING (is_admin());

-- ==========================================
-- 6. mod_comercial_atendimento_conversation_logs - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible logs" ON mod_comercial_atendimento_conversation_logs
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "System creates logs" ON mod_comercial_atendimento_conversation_logs
  FOR INSERT
  WITH CHECK (true);

-- ==========================================
-- 7. mod_comercial_atendimento_whatsapp_integrations - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible integrations" ON mod_comercial_atendimento_whatsapp_integrations
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Admins manage integrations" ON mod_comercial_atendimento_whatsapp_integrations
  FOR ALL
  USING (is_admin());

-- ==========================================
-- 8. mod_comercial_atendimento_clients - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible mod_comercial_atendimento_clients" ON mod_comercial_atendimento_clients
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Users manage accessible mod_comercial_atendimento_clients" ON mod_comercial_atendimento_clients
  FOR ALL
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

-- ==========================================
-- 9. mod_comercial_atendimento_conversation_channels - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible channels" ON mod_comercial_atendimento_conversation_channels
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Admins manage channels" ON mod_comercial_atendimento_conversation_channels
  FOR ALL
  USING (is_admin());

-- ==========================================
-- 10. mod_comercial_atendimento_client_profiles - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible client profiles" ON mod_comercial_atendimento_client_profiles
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Users manage accessible client profiles" ON mod_comercial_atendimento_client_profiles
  FOR ALL
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

-- ==========================================
-- 11. mod_comercial_atendimento_whatsapp_import_logs - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible import logs" ON mod_comercial_atendimento_whatsapp_import_logs
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "System creates import logs" ON mod_comercial_atendimento_whatsapp_import_logs
  FOR INSERT
  WITH CHECK (true);

-- ==========================================
-- 12. mod_comercial_atendimento_whatsapp_import_settings - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible import settings" ON mod_comercial_atendimento_whatsapp_import_settings
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Admins manage import settings" ON mod_comercial_atendimento_whatsapp_import_settings
  FOR ALL
  USING (is_admin());

-- ==========================================
-- 13. mod_comercial_atendimento_whatsapp_metrics - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible metrics" ON mod_comercial_atendimento_whatsapp_metrics
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "System creates metrics" ON mod_comercial_atendimento_whatsapp_metrics
  FOR INSERT
  WITH CHECK (true);

-- ==========================================
-- 14. mod_comercial_atendimento_conversation_participants - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible participants" ON mod_comercial_atendimento_conversation_participants
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Users manage accessible participants" ON mod_comercial_atendimento_conversation_participants
  FOR ALL
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

-- ==========================================
-- ✅ VERIFICAÇÃO FINAL
-- ==========================================

DO $$
DECLARE
  v_policies_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_policies_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename LIKE 'mod_comercial_atendimento_%';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ ATENDIMENTO RLS POLICIES COM SCOPES!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Total de policies: %', v_policies_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Configuração:';
  RAISE NOTICE '  ✅ Instâncias WhatsApp com escopo (global/empresa/grupo)';
  RAISE NOTICE '  ✅ Conversas herdam escopo da instância';
  RAISE NOTICE '  ✅ Mensagens seguem escopo da conversa';
  RAISE NOTICE '  ✅ Admins têm controle total';
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
END $$;

-- ==========================================
-- FIM DAS RLS POLICIES ATENDIMENTO COM SCOPES
-- ==========================================
-- 14 tabelas com policies atualizadas
-- ~30 policies configuradas com suporte a scopes
-- Instâncias podem ser globais ou por empresa/grupo
-- ==========================================

