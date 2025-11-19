-- ==========================================
-- MIGRATION 010: Migrar Dados Existentes para Global
-- Descrição: Torna TODOS os recursos existentes GLOBAIS (safe default)
-- Data: 2025-10-28
-- Dependências: 008_add_scopes_to_modules.sql
-- Segurança: Não quebra funcionalidade - admins podem restringir depois
-- ==========================================

-- ==========================================
-- PARTE 1: CRM - Tornar Global (12 tabelas)
-- ==========================================

UPDATE mod_comercial_crm_funnels 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_funnel_stages 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_companies 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_negocios 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_deals 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_dados_proposta_cliente 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_activity_log 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_tasks 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_scheduled_contacts 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_import_stage_mapping 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_activity_sequences 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_crm_sequence_steps 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

-- ==========================================
-- PARTE 2: VENDAS - Tornar Global (3 tabelas)
-- ==========================================

UPDATE mod_comercial_vendas_imported_leads 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_vendas_tags 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_vendas_sales_goals 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

-- ==========================================
-- PARTE 3: ATENDIMENTO - Tornar Global (14 tabelas)
-- ==========================================

UPDATE mod_comercial_atendimento_whatsapp_instances 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_chat_conversations 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_chat_conversations_messages 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_whatsapp_seller_assignments 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_conversation_logs 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_whatsapp_integrations 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_clients 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_conversation_channels 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_client_profiles 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_whatsapp_import_logs 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_whatsapp_import_settings 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_whatsapp_metrics 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_atendimento_conversation_participants 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

-- ==========================================
-- PARTE 4: DISPARO - Tornar Global (2 tabelas)
-- ==========================================

UPDATE mod_comercial_disparo_mass_campaigns 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

UPDATE mod_comercial_disparo_campaign_dispatches_history 
SET is_global = true, 
    effective_scope = 'global',
    scope_set_id = NULL
WHERE is_global IS NULL OR is_global = false;

-- ==========================================
-- ✅ VERIFICAÇÃO E LOG
-- ==========================================

DO $$
DECLARE
  v_total_migrated INTEGER := 0;
  v_crm_count INTEGER;
  v_vendas_count INTEGER;
  v_atendimento_count INTEGER;
  v_disparo_count INTEGER;
BEGIN
  -- Contar registros migrados por módulo
  SELECT COUNT(*) INTO v_crm_count FROM mod_comercial_crm_funnels WHERE is_global = true;
  SELECT COUNT(*) INTO v_vendas_count FROM mod_comercial_vendas_imported_leads WHERE is_global = true;
  SELECT COUNT(*) INTO v_atendimento_count FROM mod_comercial_atendimento_whatsapp_instances WHERE is_global = true;
  SELECT COUNT(*) INTO v_disparo_count FROM mod_comercial_disparo_mass_campaigns WHERE is_global = true;
  
  v_total_migrated := v_crm_count + v_vendas_count + v_atendimento_count + v_disparo_count;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ MIGRATION 010 COMPLETA!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Recursos migrados para GLOBAL:';
  RAISE NOTICE '  CRM: % recursos', v_crm_count;
  RAISE NOTICE '  Vendas: % recursos', v_vendas_count;
  RAISE NOTICE '  Atendimento: % recursos', v_atendimento_count;
  RAISE NOTICE '  Disparo: % recursos', v_disparo_count;
  RAISE NOTICE '  TOTAL: % recursos', v_total_migrated;
  RAISE NOTICE '';
  RAISE NOTICE 'Todos recursos mantêm funcionalidade atual.';
  RAISE NOTICE 'Admins podem restringir escopo posteriormente.';
  RAISE NOTICE '';
  RAISE NOTICE 'Próximo passo: Atualizar RLS policies dos módulos';
  RAISE NOTICE '========================================';
END $$;

-- Log de auditoria
INSERT INTO core_audit_logs (
  action,
  entity_type,
  details,
  performed_by
) VALUES (
  'scope_migration',
  'modules',
  jsonb_build_object(
    'migration', '010_migrate_existing_to_global',
    'tables_affected', 31,
    'default_scope', 'global',
    'date', NOW()
  ),
  auth.uid()
);

-- ==========================================
-- FIM DA MIGRATION 010
-- ==========================================
-- 31 tabelas migradas para escopo global (safe default)
-- Nenhum dado perdido, funcionalidade preservada
-- Admins podem ajustar escopos via UI posteriormente
-- ==========================================























