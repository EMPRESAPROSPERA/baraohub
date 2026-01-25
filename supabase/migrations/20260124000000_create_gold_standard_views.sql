-- ============================================================================
-- MIGRATION: GOLD STANDARD ARCHITECTURE (VIEWS + RLS)
-- DATE: 2026-01-24
-- DESCRIPTION: Creates Updatable Views for all major system tables.
--              These views enforce 'security_invoker' to respect RLS policies.
--              The application should interact with these VIEWs, not TABLEs.
-- ============================================================================

-- CORE SYSTEM
CREATE OR REPLACE VIEW public.vw_core_profiles WITH (security_invoker = true) AS SELECT * FROM public.core_profiles;
CREATE OR REPLACE VIEW public.vw_core_settings WITH (security_invoker = true) AS SELECT * FROM public.core_settings;
CREATE OR REPLACE VIEW public.vw_core_units WITH (security_invoker = true) AS SELECT * FROM public.core_units;
CREATE OR REPLACE VIEW public.vw_core_user_roles WITH (security_invoker = true) AS SELECT * FROM public.core_user_roles;


-- CRM & SALES (Comercial)
CREATE OR REPLACE VIEW public.vw_mod_crm_customers WITH (security_invoker = true) AS SELECT * FROM public.mod_crm_customers;
CREATE OR REPLACE VIEW public.vw_mod_crm_leads WITH (security_invoker = true) AS SELECT * FROM public.mod_crm_leads;
CREATE OR REPLACE VIEW public.vw_mod_crm_proposals WITH (security_invoker = true) AS SELECT * FROM public.mod_crm_proposals;
CREATE OR REPLACE VIEW public.vw_mod_crm_quote_items WITH (security_invoker = true) AS SELECT * FROM public.mod_crm_quote_items;
CREATE OR REPLACE VIEW public.vw_mod_finance_sales WITH (security_invoker = true) AS SELECT * FROM public.mod_finance_sales;
CREATE OR REPLACE VIEW public.vw_mod_comercial_crm_deals WITH (security_invoker = true) AS SELECT * FROM public.mod_comercial_crm_deals;

-- PRODUCTION (Produção)
CREATE OR REPLACE VIEW public.vw_mod_production_orders WITH (security_invoker = true) AS SELECT * FROM public.mod_production_orders;


-- HR (Recursos Humanos)
CREATE OR REPLACE VIEW public.vw_mod_rh_funcionarios WITH (security_invoker = true) AS SELECT * FROM public.mod_rh_funcionarios;
CREATE OR REPLACE VIEW public.vw_mod_rh_controle_ponto WITH (security_invoker = true) AS SELECT * FROM public.mod_rh_controle_ponto;

-- FINANCE (Financeiro)


-- AUTOMATION & ATTENDANCE
CREATE OR REPLACE VIEW public.vw_core_n8n_webhook_payload_configs WITH (security_invoker = true) AS SELECT * FROM public.core_n8n_webhook_payload_configs;
CREATE OR REPLACE VIEW public.vw_n8n_setups WITH (security_invoker = true) AS SELECT * FROM public.n8n_setups;
CREATE OR REPLACE VIEW public.vw_mod_attendance_messages WITH (security_invoker = true) AS SELECT * FROM public.mod_attendance_messages;

-- COMMENTARY
COMMENT ON VIEW public.vw_core_profiles IS 'Gold Standard View for Core Profiles (RLS Enforced)';
