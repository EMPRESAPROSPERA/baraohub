-- Migration: Standardize Remaining 30 Legacy Views (Stock, Finance, CRM, Core)
-- Pattern: X -> vw_mod_X or vw_core_X

-- Safety Drops (duplicates)
DROP VIEW IF EXISTS public.vw_mod_stock_catalog_fiscal_data CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_categories CASCADE;
DROP VIEW IF EXISTS public.vw_mod_finance_chart_categories CASCADE;
DROP VIEW IF EXISTS public.vw_mod_finance_chart_of_accounts CASCADE;
DROP VIEW IF EXISTS public.vw_mod_finance_chart_subcategories CASCADE;
DROP VIEW IF EXISTS public.vw_core_company_n8n_integrations CASCADE;
DROP VIEW IF EXISTS public.vw_mod_finance_cost_centers CASCADE;
DROP VIEW IF EXISTS public.vw_mod_crm_deals CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_dof_cargas CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_dof_files CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_dof_lotes CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_dof_saidas CASCADE;
DROP VIEW IF EXISTS public.vw_mod_crm_funnel_stages CASCADE;
DROP VIEW IF EXISTS public.vw_mod_crm_funnels CASCADE;
DROP VIEW IF EXISTS public.vw_mod_finance_installments CASCADE;
DROP VIEW IF EXISTS public.vw_mod_finance_monthly_targets CASCADE;
DROP VIEW IF EXISTS public.vw_mod_finance_payment_configurations CASCADE;
DROP VIEW IF EXISTS public.vw_mod_finance_payment_methods CASCADE;
DROP VIEW IF EXISTS public.vw_mod_finance_payment_rules CASCADE;
DROP VIEW IF EXISTS public.vw_core_profiles CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_species CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_species_catalog CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_standard_lengths CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_balances CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_movements CASCADE;
DROP VIEW IF EXISTS public.vw_mod_crm_tags CASCADE;
DROP VIEW IF EXISTS public.vw_mod_finance_transactions CASCADE;
DROP VIEW IF EXISTS public.vw_core_user_roles CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_wood_types CASCADE;

-- Rename Operations
-- Stock
ALTER VIEW public.catalog_fiscal_data RENAME TO vw_mod_stock_catalog_fiscal_data;
ALTER VIEW public.catalog_items RENAME TO vw_mod_stock_catalog_items;
ALTER VIEW public.categories RENAME TO vw_mod_stock_categories;
ALTER VIEW public.dof_cargas RENAME TO vw_mod_stock_dof_cargas;
ALTER VIEW public.dof_files RENAME TO vw_mod_stock_dof_files;
ALTER VIEW public.dof_lotes RENAME TO vw_mod_stock_dof_lotes;
ALTER VIEW public.dof_saidas RENAME TO vw_mod_stock_dof_saidas;
ALTER VIEW public.species RENAME TO vw_mod_stock_species;
ALTER VIEW public.species_catalog RENAME TO vw_mod_stock_species_catalog;
ALTER VIEW public.standard_lengths RENAME TO vw_mod_stock_standard_lengths;
ALTER VIEW public.stock_balances RENAME TO vw_mod_stock_balances;
ALTER VIEW public.stock_movements RENAME TO vw_mod_stock_movements;
ALTER VIEW public.wood_types RENAME TO vw_mod_stock_wood_types;

-- Finance
ALTER VIEW public.chart_categories RENAME TO vw_mod_finance_chart_categories;
ALTER VIEW public.chart_of_accounts RENAME TO vw_mod_finance_chart_of_accounts;
ALTER VIEW public.chart_subcategories RENAME TO vw_mod_finance_chart_subcategories;
ALTER VIEW public.cost_centers RENAME TO vw_mod_finance_cost_centers;
ALTER VIEW public.installments RENAME TO vw_mod_finance_installments;
ALTER VIEW public.monthly_targets RENAME TO vw_mod_finance_monthly_targets;
ALTER VIEW public.payment_configurations RENAME TO vw_mod_finance_payment_configurations;
ALTER VIEW public.payment_methods RENAME TO vw_mod_finance_payment_methods;
ALTER VIEW public.payment_rules RENAME TO vw_mod_finance_payment_rules;
ALTER VIEW public.transactions RENAME TO vw_mod_finance_transactions;

-- CRM
ALTER VIEW public.deals RENAME TO vw_mod_crm_deals;
ALTER VIEW public.funnel_stages RENAME TO vw_mod_crm_funnel_stages;
ALTER VIEW public.funnels RENAME TO vw_mod_crm_funnels;
ALTER VIEW public.tags RENAME TO vw_mod_crm_tags;

-- Core
ALTER VIEW public.company_n8n_integrations RENAME TO vw_core_company_n8n_integrations;
ALTER VIEW public.profiles RENAME TO vw_core_profiles;
ALTER VIEW public.user_roles RENAME TO vw_core_user_roles;
