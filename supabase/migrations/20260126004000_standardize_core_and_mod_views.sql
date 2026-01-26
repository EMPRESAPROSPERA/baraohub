-- Migration: Standardize ALL Remaining Views (Core & Commercial)
-- Pattern: X -> vw_X

-- Helper to drop collisions
DO $$
DECLARE
    r RECORD;
BEGIN
    -- List of views we are about to rename TO (Target Names)
    -- We drop them if they exist to allow rename.
    FOR r IN SELECT viewname FROM pg_views WHERE viewname LIKE 'vw_%'
    LOOP
        -- If we are going to rename 'core_companies' to 'vw_core_companies',
        -- we must ensure 'vw_core_companies' doesn't exist or is dropped.
        -- We handle specific known ones manually below for safety, 
        -- or we can try to be generic but SQL naming logic is hard in dynamic block.
    END LOOP;
END $$;

-- Drop Targets (Safety first)
DROP VIEW IF EXISTS public.vw_core_access_levels CASCADE;
DROP VIEW IF EXISTS public.vw_core_audit_logs CASCADE;
DROP VIEW IF EXISTS public.vw_core_business_units CASCADE;
DROP VIEW IF EXISTS public.vw_core_cms_pages CASCADE;
DROP VIEW IF EXISTS public.vw_core_companies CASCADE;
DROP VIEW IF EXISTS public.vw_core_company_types CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_business_units CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_companies CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_company_types CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_design_components CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_design_presets CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_design_system_settings CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_design_themes CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_design_tokens CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_module_resource_scopes CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_module_tenant_configs CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_org_groups CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_scope_set_members CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_scope_sets CASCADE;
DROP VIEW IF EXISTS public.vw_core_hub_user_theme_preferences CASCADE;
DROP VIEW IF EXISTS public.vw_core_module_access_rules CASCADE;
DROP VIEW IF EXISTS public.vw_core_module_permissions CASCADE;
DROP VIEW IF EXISTS public.vw_core_modules CASCADE;
DROP VIEW IF EXISTS public.vw_core_n8n_webhook_payload_configs CASCADE;
DROP VIEW IF EXISTS public.vw_core_profiles CASCADE;
DROP VIEW IF EXISTS public.vw_core_settings CASCADE;
DROP VIEW IF EXISTS public.vw_core_supabase_credentials CASCADE;
DROP VIEW IF EXISTS public.vw_core_supabase_credentials_audit CASCADE;
DROP VIEW IF EXISTS public.vw_core_units CASCADE;
DROP VIEW IF EXISTS public.vw_core_user_companies CASCADE;
DROP VIEW IF EXISTS public.vw_core_user_roles CASCADE;
DROP VIEW IF EXISTS public.vw_core_visual_builder_presets CASCADE;
-- Commercial
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_chat_conversations CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_chat_conversations_messages CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_client_profiles CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_clients CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_conversation_channels CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_conversation_logs CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_conversation_participants CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_integracao_configs CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_whatsapp_contacts CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_whatsapp_contacts_history CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_whatsapp_import_logs CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_whatsapp_import_settings CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_whatsapp_instances CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_whatsapp_integrations CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_whatsapp_metrics CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_whatsapp_n8n_logs CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_whatsapp_n8n_setup CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_atendimento_whatsapp_seller_assignments CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_contacts CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_activity_log CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_activity_sequences CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_companies CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_dados_proposta_cliente CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_deals CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_funnel_stages CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_funnels CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_import_stage_mapping CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_scheduled_contacts CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_sequence_steps CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_crm_tasks CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_disparo_campaign_dispatches_history CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_disparo_mass_campaigns CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_orcamentos_itens CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_pdf_templates CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_proposal_items CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_proposals CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_vendas_imported_leads CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_vendas_sales_goals CASCADE;
DROP VIEW IF EXISTS public.vw_mod_comercial_vendas_tags CASCADE;
DROP VIEW IF EXISTS public.vw_mod_estoque_produto_comprimento CASCADE;

-- RENAME Operations (Source -> vw_Source)
-- Core
ALTER VIEW public.core_access_levels RENAME TO vw_core_access_levels;
ALTER VIEW public.core_audit_logs RENAME TO vw_core_audit_logs;
ALTER VIEW public.core_business_units RENAME TO vw_core_business_units;
ALTER VIEW public.core_cms_pages RENAME TO vw_core_cms_pages;
ALTER VIEW public.core_companies RENAME TO vw_core_companies;
ALTER VIEW public.core_company_types RENAME TO vw_core_company_types;
ALTER VIEW public.core_hub_business_units RENAME TO vw_core_hub_business_units;
ALTER VIEW public.core_hub_companies RENAME TO vw_core_hub_companies;
ALTER VIEW public.core_hub_company_types RENAME TO vw_core_hub_company_types;
ALTER VIEW public.core_hub_design_components RENAME TO vw_core_hub_design_components;
ALTER VIEW public.core_hub_design_presets RENAME TO vw_core_hub_design_presets;
ALTER VIEW public.core_hub_design_system_settings RENAME TO vw_core_hub_design_system_settings;
ALTER VIEW public.core_hub_design_themes RENAME TO vw_core_hub_design_themes;
ALTER VIEW public.core_hub_design_tokens RENAME TO vw_core_hub_design_tokens;
ALTER VIEW public.core_hub_module_resource_scopes RENAME TO vw_core_hub_module_resource_scopes;
ALTER VIEW public.core_hub_module_tenant_configs RENAME TO vw_core_hub_module_tenant_configs;
ALTER VIEW public.core_hub_org_groups RENAME TO vw_core_hub_org_groups;
ALTER VIEW public.core_hub_scope_set_members RENAME TO vw_core_hub_scope_set_members;
ALTER VIEW public.core_hub_scope_sets RENAME TO vw_core_hub_scope_sets;
ALTER VIEW public.core_hub_user_theme_preferences RENAME TO vw_core_hub_user_theme_preferences;
ALTER VIEW public.core_module_access_rules RENAME TO vw_core_module_access_rules;
ALTER VIEW public.core_module_permissions RENAME TO vw_core_module_permissions;
ALTER VIEW public.core_modules RENAME TO vw_core_modules;
ALTER VIEW public.core_n8n_webhook_payload_configs RENAME TO vw_core_n8n_webhook_payload_configs;
ALTER VIEW public.core_profiles RENAME TO vw_core_profiles;
ALTER VIEW public.core_settings RENAME TO vw_core_settings;
ALTER VIEW public.core_supabase_credentials RENAME TO vw_core_supabase_credentials;
ALTER VIEW public.core_supabase_credentials_audit RENAME TO vw_core_supabase_credentials_audit;
ALTER VIEW public.core_units RENAME TO vw_core_units;
ALTER VIEW public.core_user_companies RENAME TO vw_core_user_companies;
ALTER VIEW public.core_user_roles RENAME TO vw_core_user_roles;
ALTER VIEW public.core_visual_builder_presets RENAME TO vw_core_visual_builder_presets;

-- Commercial & Mod (Rename mod_... to vw_mod_...)
ALTER VIEW public.mod_comercial_atendimento_chat_conversations RENAME TO vw_mod_comercial_atendimento_chat_conversations;
ALTER VIEW public.mod_comercial_atendimento_chat_conversations_messages RENAME TO vw_mod_comercial_atendimento_chat_conversations_messages;
ALTER VIEW public.mod_comercial_atendimento_client_profiles RENAME TO vw_mod_comercial_atendimento_client_profiles;
ALTER VIEW public.mod_comercial_atendimento_clients RENAME TO vw_mod_comercial_atendimento_clients;
ALTER VIEW public.mod_comercial_atendimento_conversation_channels RENAME TO vw_mod_comercial_atendimento_conversation_channels;
ALTER VIEW public.mod_comercial_atendimento_conversation_logs RENAME TO vw_mod_comercial_atendimento_conversation_logs;
ALTER VIEW public.mod_comercial_atendimento_conversation_participants RENAME TO vw_mod_comercial_atendimento_conversation_participants;
ALTER VIEW public.mod_comercial_atendimento_integracao_configs RENAME TO vw_mod_comercial_atendimento_integracao_configs;
ALTER VIEW public.mod_comercial_atendimento_whatsapp_contacts RENAME TO vw_mod_comercial_atendimento_whatsapp_contacts;
ALTER VIEW public.mod_comercial_atendimento_whatsapp_contacts_history RENAME TO vw_mod_comercial_atendimento_whatsapp_contacts_history;
ALTER VIEW public.mod_comercial_atendimento_whatsapp_import_logs RENAME TO vw_mod_comercial_atendimento_whatsapp_import_logs;
ALTER VIEW public.mod_comercial_atendimento_whatsapp_import_settings RENAME TO vw_mod_comercial_atendimento_whatsapp_import_settings;
ALTER VIEW public.mod_comercial_atendimento_whatsapp_instances RENAME TO vw_mod_comercial_atendimento_whatsapp_instances;
ALTER VIEW public.mod_comercial_atendimento_whatsapp_integrations RENAME TO vw_mod_comercial_atendimento_whatsapp_integrations;
ALTER VIEW public.mod_comercial_atendimento_whatsapp_metrics RENAME TO vw_mod_comercial_atendimento_whatsapp_metrics;
ALTER VIEW public.mod_comercial_atendimento_whatsapp_n8n_logs RENAME TO vw_mod_comercial_atendimento_whatsapp_n8n_logs;
ALTER VIEW public.mod_comercial_atendimento_whatsapp_n8n_setup RENAME TO vw_mod_comercial_atendimento_whatsapp_n8n_setup;
ALTER VIEW public.mod_comercial_atendimento_whatsapp_seller_assignments RENAME TO vw_mod_comercial_atendimento_whatsapp_seller_assignments;
ALTER VIEW public.mod_comercial_contacts RENAME TO vw_mod_comercial_contacts;
ALTER VIEW public.mod_comercial_crm_activity_log RENAME TO vw_mod_comercial_crm_activity_log;
ALTER VIEW public.mod_comercial_crm_activity_sequences RENAME TO vw_mod_comercial_crm_activity_sequences;
ALTER VIEW public.mod_comercial_crm_companies RENAME TO vw_mod_comercial_crm_companies;
ALTER VIEW public.mod_comercial_crm_dados_proposta_cliente RENAME TO vw_mod_comercial_crm_dados_proposta_cliente;
ALTER VIEW public.mod_comercial_crm_deals RENAME TO vw_mod_comercial_crm_deals;
ALTER VIEW public.mod_comercial_crm_funnel_stages RENAME TO vw_mod_comercial_crm_funnel_stages;
ALTER VIEW public.mod_comercial_crm_funnels RENAME TO vw_mod_comercial_crm_funnels;
ALTER VIEW public.mod_comercial_crm_import_stage_mapping RENAME TO vw_mod_comercial_crm_import_stage_mapping;
ALTER VIEW public.mod_comercial_crm_scheduled_contacts RENAME TO vw_mod_comercial_crm_scheduled_contacts;
ALTER VIEW public.mod_comercial_crm_sequence_steps RENAME TO vw_mod_comercial_crm_sequence_steps;
ALTER VIEW public.mod_comercial_crm_tasks RENAME TO vw_mod_comercial_crm_tasks;
ALTER VIEW public.mod_comercial_disparo_campaign_dispatches_history RENAME TO vw_mod_comercial_disparo_campaign_dispatches_history;
ALTER VIEW public.mod_comercial_disparo_mass_campaigns RENAME TO vw_mod_comercial_disparo_mass_campaigns;
ALTER VIEW public.mod_comercial_orcamentos_itens RENAME TO vw_mod_comercial_orcamentos_itens;
ALTER VIEW public.mod_comercial_pdf_templates RENAME TO vw_mod_comercial_pdf_templates;
ALTER VIEW public.mod_comercial_proposal_items RENAME TO vw_mod_comercial_proposal_items;
ALTER VIEW public.mod_comercial_proposals RENAME TO vw_mod_comercial_proposals;
ALTER VIEW public.mod_comercial_vendas_imported_leads RENAME TO vw_mod_comercial_vendas_imported_leads;
ALTER VIEW public.mod_comercial_vendas_sales_goals RENAME TO vw_mod_comercial_vendas_sales_goals;
ALTER VIEW public.mod_comercial_vendas_tags RENAME TO vw_mod_comercial_vendas_tags;

-- Stock Exception
ALTER VIEW public.mod_estoque_produto_comprimento RENAME TO vw_mod_estoque_produto_comprimento;
