-- Migration: Unify Database Schemas (Replace Public Tables with Views)
-- Updated to use CASCADE to handle foreign key constraints between redundant public tables.

-- 1. mod_crm_price_list_items
DROP TABLE IF EXISTS public.mod_crm_price_list_items CASCADE;
CREATE OR REPLACE VIEW public.mod_crm_price_list_items AS SELECT * FROM mod_crm.price_list_items;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_crm_price_list_items TO authenticated;

-- 2. mod_crm_price_lists
DROP TABLE IF EXISTS public.mod_crm_price_lists CASCADE;
CREATE OR REPLACE VIEW public.mod_crm_price_lists AS SELECT * FROM mod_crm.price_lists;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_crm_price_lists TO authenticated;

-- 3. mod_logistics_deliveries
DROP TABLE IF EXISTS public.mod_logistics_deliveries CASCADE;
CREATE OR REPLACE VIEW public.mod_logistics_deliveries AS SELECT * FROM mod_logistics.deliveries;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_logistics_deliveries TO authenticated;

-- 4. mod_marketing_ads_integrations
DROP TABLE IF EXISTS public.mod_marketing_ads_integrations CASCADE;
CREATE OR REPLACE VIEW public.mod_marketing_ads_integrations AS SELECT * FROM mod_marketing.ads_integrations;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_marketing_ads_integrations TO authenticated;

-- 5. mod_marketing_campaigns
DROP TABLE IF EXISTS public.mod_marketing_campaigns CASCADE;
CREATE OR REPLACE VIEW public.mod_marketing_campaigns AS SELECT * FROM mod_marketing.campaigns;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_marketing_campaigns TO authenticated;

-- 6. mod_production_order_history
DROP TABLE IF EXISTS public.mod_production_order_history CASCADE;
CREATE OR REPLACE VIEW public.mod_production_order_history AS SELECT * FROM mod_production.order_history;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_production_order_history TO authenticated;

-- 7. mod_production_order_steps
DROP TABLE IF EXISTS public.mod_production_order_steps CASCADE;
CREATE OR REPLACE VIEW public.mod_production_order_steps AS SELECT * FROM mod_production.order_steps;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_production_order_steps TO authenticated;

-- 8. mod_production_orders
DROP TABLE IF EXISTS public.mod_production_orders CASCADE;
CREATE OR REPLACE VIEW public.mod_production_orders AS SELECT * FROM mod_production.orders;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_production_orders TO authenticated;

-- 9. mod_production_pause_reasons
DROP TABLE IF EXISTS public.mod_production_pause_reasons CASCADE;
CREATE OR REPLACE VIEW public.mod_production_pause_reasons AS SELECT * FROM mod_production.pause_reasons;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_production_pause_reasons TO authenticated;

-- 10. mod_production_pauses
DROP TABLE IF EXISTS public.mod_production_pauses CASCADE;
CREATE OR REPLACE VIEW public.mod_production_pauses AS SELECT * FROM mod_production.pauses;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_production_pauses TO authenticated;

-- 11. mod_production_quality_control
DROP TABLE IF EXISTS public.mod_production_quality_control CASCADE;
CREATE OR REPLACE VIEW public.mod_production_quality_control AS SELECT * FROM mod_production.quality_control;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_production_quality_control TO authenticated;

-- 12. mod_production_step_templates
DROP TABLE IF EXISTS public.mod_production_step_templates CASCADE;
CREATE OR REPLACE VIEW public.mod_production_step_templates AS SELECT * FROM mod_production.step_templates;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_production_step_templates TO authenticated;
