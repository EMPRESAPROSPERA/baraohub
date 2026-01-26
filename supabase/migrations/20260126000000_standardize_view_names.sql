-- Migration: Standardize View Names (Rename mod_... to vw_mod_...) - RETRY WITH CASCADE

-- 1. Helper block to Drop potential duplicates before renaming
-- CRM
DROP VIEW IF EXISTS public.vw_mod_crm_leads CASCADE;
DROP VIEW IF EXISTS public.vw_mod_crm_customers CASCADE;
DROP VIEW IF EXISTS public.vw_mod_crm_proposals CASCADE;
DROP VIEW IF EXISTS public.vw_mod_crm_quote_items CASCADE;
-- Production
DROP VIEW IF EXISTS public.vw_mod_production_orders CASCADE;
DROP VIEW IF EXISTS public.vw_mod_production_order_items CASCADE; 
DROP VIEW IF EXISTS public.vw_mod_production_order_history CASCADE;
DROP VIEW IF EXISTS public.vw_mod_production_pause_reasons CASCADE;
DROP VIEW IF EXISTS public.vw_mod_production_quality_control CASCADE;

-- 2. RENAME Operations (Source: mod_... -> Target: vw_mod_...)

-- RH
ALTER VIEW public.mod_rh_funcionarios RENAME TO vw_mod_rh_funcionarios;
ALTER VIEW public.mod_rh_candidatos RENAME TO vw_mod_rh_candidatos;
ALTER VIEW public.mod_rh_entrevistas RENAME TO vw_mod_rh_entrevistas;
ALTER VIEW public.mod_rh_historico_funcionario RENAME TO vw_mod_rh_historico_funcionario;
ALTER VIEW public.mod_rh_controle_ponto RENAME TO vw_mod_rh_controle_ponto;

-- Supply
ALTER VIEW public.mod_supply_fornecedores RENAME TO vw_mod_supply_fornecedores;
ALTER VIEW public.mod_supply_pedidos_compra RENAME TO vw_mod_supply_pedidos_compra;
ALTER VIEW public.mod_supply_pedidos_compra_itens RENAME TO vw_mod_supply_pedidos_compra_itens;

-- Logistics
ALTER VIEW public.mod_logistics_vehicles RENAME TO vw_mod_logistics_vehicles;
ALTER VIEW public.mod_logistics_deliveries RENAME TO vw_mod_logistics_deliveries;

-- Production
ALTER VIEW public.mod_production_orders RENAME TO vw_mod_production_orders;
-- ALTER VIEW public.mod_production_order_items RENAME TO vw_mod_production_order_items;
ALTER VIEW public.mod_production_order_history RENAME TO vw_mod_production_order_history;
ALTER VIEW public.mod_production_order_steps RENAME TO vw_mod_production_order_steps;
ALTER VIEW public.mod_production_pause_reasons RENAME TO vw_mod_production_pause_reasons;
ALTER VIEW public.mod_production_pauses RENAME TO vw_mod_production_pauses;
ALTER VIEW public.mod_production_quality_control RENAME TO vw_mod_production_quality_control;
ALTER VIEW public.mod_production_step_templates RENAME TO vw_mod_production_step_templates;
ALTER VIEW public.mod_production_models RENAME TO vw_mod_production_models;
ALTER VIEW public.mod_production_work_centers RENAME TO vw_mod_production_work_centers;

-- CRM
ALTER VIEW public.mod_crm_leads RENAME TO vw_mod_crm_leads;
ALTER VIEW public.mod_crm_customers RENAME TO vw_mod_crm_customers;
ALTER VIEW public.mod_crm_proposals RENAME TO vw_mod_crm_proposals;
ALTER VIEW public.mod_crm_quote_items RENAME TO vw_mod_crm_quote_items;
ALTER VIEW public.mod_crm_price_lists RENAME TO vw_mod_crm_price_lists;
ALTER VIEW public.mod_crm_price_list_items RENAME TO vw_mod_crm_price_list_items;
ALTER VIEW public.mod_crm_orders RENAME TO vw_mod_crm_orders;
ALTER VIEW public.mod_crm_order_items RENAME TO vw_mod_crm_order_items;

-- Finance
ALTER VIEW public.mod_finance_sales RENAME TO vw_mod_finance_sales;
ALTER VIEW public.mod_finance_cost_profiles RENAME TO vw_mod_finance_cost_profiles;

-- Marketing
ALTER VIEW public.mod_marketing_campaigns RENAME TO vw_mod_marketing_campaigns;
ALTER VIEW public.mod_marketing_ads_integrations RENAME TO vw_mod_marketing_ads_integrations;

-- Stock
ALTER VIEW public.mod_stock_products RENAME TO vw_mod_stock_products;
ALTER VIEW public.mod_stock_movements RENAME TO vw_mod_stock_movements;
