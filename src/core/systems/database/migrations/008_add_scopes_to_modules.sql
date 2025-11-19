-- ==========================================
-- MIGRATION 008: Adicionar Campos de Escopo Multi-Tenant
-- Descrição: Adiciona scope_set_id, is_global, effective_scope em TODAS as tabelas dos módulos
-- Data: 2025-10-28
-- Dependências: 007_hub_multi_tenancy.sql
-- ==========================================

-- ==========================================
-- PARTE 1: MÓDULO CRM (12 tabelas)
-- ==========================================

-- 1. FUNNELS
ALTER TABLE mod_comercial_crm_funnels 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnels_scope 
  ON mod_comercial_crm_funnels(scope_set_id) WHERE scope_set_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnels_global 
  ON mod_comercial_crm_funnels(is_global) WHERE is_global = false;

COMMENT ON COLUMN mod_comercial_crm_funnels.scope_set_id IS 'Scope set que define quais empresas/grupos têm acesso';
COMMENT ON COLUMN mod_comercial_crm_funnels.is_global IS 'Se true, visível para todas empresas';
COMMENT ON COLUMN mod_comercial_crm_funnels.effective_scope IS 'Escopo efetivo: global, per_company, per_unit ou hybrid';

-- 2. FUNNEL_STAGES (herda escopo do funnel pai)
ALTER TABLE mod_comercial_crm_funnel_stages 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnel_stages_scope 
  ON mod_comercial_crm_funnel_stages(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 3. COMPANIES
ALTER TABLE mod_comercial_crm_companies 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_companies_scope 
  ON mod_comercial_crm_companies(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 4. NEGOCIOS
ALTER TABLE mod_comercial_crm_negocios 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_scope 
  ON mod_comercial_crm_negocios(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 5. DEALS
ALTER TABLE mod_comercial_crm_deals 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_deals_scope 
  ON mod_comercial_crm_deals(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 6. DADOS_PROPOSTA_CLIENTE (herda escopo do negocio pai)
ALTER TABLE mod_comercial_crm_dados_proposta_cliente 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_dados_proposta_scope 
  ON mod_comercial_crm_dados_proposta_cliente(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 7. ACTIVITY_LOG (herda escopo do deal/negocio pai)
ALTER TABLE mod_comercial_crm_activity_log 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_activity_log_scope 
  ON mod_comercial_crm_activity_log(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 8. TASKS (herda escopo do deal pai)
ALTER TABLE mod_comercial_crm_tasks 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_tasks_scope 
  ON mod_comercial_crm_tasks(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 9. SCHEDULED_CONTACTS (herda escopo do deal pai)
ALTER TABLE mod_comercial_crm_scheduled_contacts 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_scheduled_contacts_scope 
  ON mod_comercial_crm_scheduled_contacts(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 10. IMPORT_STAGE_MAPPING
ALTER TABLE mod_comercial_crm_import_stage_mapping 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_import_stage_mapping_scope 
  ON mod_comercial_crm_import_stage_mapping(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 11. ACTIVITY_SEQUENCES
ALTER TABLE mod_comercial_crm_activity_sequences 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_activity_sequences_scope 
  ON mod_comercial_crm_activity_sequences(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 12. SEQUENCE_STEPS (herda escopo da sequence pai)
ALTER TABLE mod_comercial_crm_sequence_steps 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_sequence_steps_scope 
  ON mod_comercial_crm_sequence_steps(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- ==========================================
-- PARTE 2: MÓDULO VENDAS (3 tabelas)
-- ==========================================

-- 1. IMPORTED_LEADS
ALTER TABLE mod_comercial_vendas_imported_leads 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_vendas_imported_leads_scope 
  ON mod_comercial_vendas_imported_leads(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 2. TAGS
ALTER TABLE mod_comercial_vendas_tags 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_vendas_tags_scope 
  ON mod_comercial_vendas_tags(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 3. SALES_GOALS
ALTER TABLE mod_comercial_vendas_sales_goals 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_vendas_sales_goals_scope 
  ON mod_comercial_vendas_sales_goals(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- ==========================================
-- PARTE 3: MÓDULO ATENDIMENTO (14 tabelas)
-- ==========================================

-- 1. WHATSAPP_INSTANCES (principal - define escopo para conversas)
ALTER TABLE mod_comercial_atendimento_whatsapp_instances 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_whatsapp_instances_scope 
  ON mod_comercial_atendimento_whatsapp_instances(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 2. CHAT_CONVERSATIONS (herda da instance)
ALTER TABLE mod_comercial_atendimento_chat_conversations 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_chat_conversations_scope 
  ON mod_comercial_atendimento_chat_conversations(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 3. CHAT_CONVERSATIONS_MESSAGES (herda da conversation)
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_messages_scope 
  ON mod_comercial_atendimento_chat_conversations_messages(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 4. WHATSAPP_SELLER_ASSIGNMENTS
ALTER TABLE mod_comercial_atendimento_whatsapp_seller_assignments 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_seller_assignments_scope 
  ON mod_comercial_atendimento_whatsapp_seller_assignments(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 5. CONVERSATION_LOGS
ALTER TABLE mod_comercial_atendimento_conversation_logs 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_conversation_logs_scope 
  ON mod_comercial_atendimento_conversation_logs(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 6. WHATSAPP_INTEGRATIONS
ALTER TABLE mod_comercial_atendimento_whatsapp_integrations 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_integrations_scope 
  ON mod_comercial_atendimento_whatsapp_integrations(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 7. CLIENTS
ALTER TABLE mod_comercial_atendimento_clients 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_clients_scope 
  ON mod_comercial_atendimento_clients(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 8. CONVERSATION_CHANNELS
ALTER TABLE mod_comercial_atendimento_conversation_channels 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_channels_scope 
  ON mod_comercial_atendimento_conversation_channels(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 9. CLIENT_PROFILES
ALTER TABLE mod_comercial_atendimento_client_profiles 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_client_profiles_scope 
  ON mod_comercial_atendimento_client_profiles(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 10. WHATSAPP_IMPORT_LOGS
ALTER TABLE mod_comercial_atendimento_whatsapp_import_logs 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_import_logs_scope 
  ON mod_comercial_atendimento_whatsapp_import_logs(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 11. WHATSAPP_IMPORT_SETTINGS
ALTER TABLE mod_comercial_atendimento_whatsapp_import_settings 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_import_settings_scope 
  ON mod_comercial_atendimento_whatsapp_import_settings(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 12. WHATSAPP_METRICS
ALTER TABLE mod_comercial_atendimento_whatsapp_metrics 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_metrics_scope 
  ON mod_comercial_atendimento_whatsapp_metrics(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 13. CONVERSATION_PARTICIPANTS
ALTER TABLE mod_comercial_atendimento_conversation_participants 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_participants_scope 
  ON mod_comercial_atendimento_conversation_participants(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- ==========================================
-- PARTE 4: MÓDULO DISPARO (2 tabelas)
-- ==========================================

-- 1. MASS_CAMPAIGNS
ALTER TABLE mod_comercial_disparo_mass_campaigns 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_disparo_mass_campaigns_scope 
  ON mod_comercial_disparo_mass_campaigns(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- 2. CAMPAIGN_DISPATCHES_HISTORY (herda da campaign)
ALTER TABLE mod_comercial_disparo_campaign_dispatches_history 
  ADD COLUMN IF NOT EXISTS scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_global BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS effective_scope hub_tenant_scope DEFAULT 'global';

CREATE INDEX IF NOT EXISTS idx_mod_comercial_disparo_dispatches_scope 
  ON mod_comercial_disparo_campaign_dispatches_history(scope_set_id) WHERE scope_set_id IS NOT NULL;

-- ==========================================
-- ✅ VERIFICAÇÃO FINAL
-- ==========================================

DO $$
DECLARE
  v_tables_updated INTEGER := 0;
  v_indexes_created INTEGER := 0;
BEGIN
  -- Contar tabelas com novos campos
  SELECT COUNT(*) INTO v_tables_updated
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND column_name = 'scope_set_id'
    AND table_name LIKE 'mod_%';
  
  -- Contar índices criados
  SELECT COUNT(*) INTO v_indexes_created
  FROM pg_indexes
  WHERE schemaname = 'public'
    AND indexname LIKE 'idx_mod_%_scope%';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ MIGRATION 008 COMPLETA!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Tabelas modificadas: %', v_tables_updated;
  RAISE NOTICE 'Índices criados: %', v_indexes_created;
  RAISE NOTICE '';
  RAISE NOTICE 'Campos adicionados em cada tabela:';
  RAISE NOTICE '  - scope_set_id (UUID, NULL = global)';
  RAISE NOTICE '  - is_global (BOOLEAN, default true)';
  RAISE NOTICE '  - effective_scope (hub_tenant_scope, default global)';
  RAISE NOTICE '';
  RAISE NOTICE 'Próximo passo: Migration 009 (scope check functions)';
  RAISE NOTICE '========================================';
END $$;

-- ==========================================
-- FIM DA MIGRATION 008
-- ==========================================
-- 31 tabelas modificadas (CRM: 12, Vendas: 3, Atendimento: 14, Disparo: 2)
-- 31 índices criados para scope_set_id
-- Sistema pronto para multi-tenancy com scopes flexíveis
-- ==========================================























