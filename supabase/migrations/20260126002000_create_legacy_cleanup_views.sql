-- Migration: Create Standard Views for Legacy Cleanup (Retry with DROP)

-- 1. Finance Bank Accounts
DROP VIEW IF EXISTS public.vw_mod_finance_bank_accounts CASCADE;
CREATE OR REPLACE VIEW public.vw_mod_finance_bank_accounts AS
SELECT * FROM mod_finance.bank_accounts;
ALTER VIEW public.vw_mod_finance_bank_accounts SET (security_invoker = true);

-- 2. CRM Quotes
DROP VIEW IF EXISTS public.vw_mod_crm_quotes CASCADE;
CREATE OR REPLACE VIEW public.vw_mod_crm_quotes AS
SELECT * FROM mod_crm.mod_crm_quotes;
ALTER VIEW public.vw_mod_crm_quotes SET (security_invoker = true);

-- 3. CRM Quote Items
DROP VIEW IF EXISTS public.vw_mod_crm_quote_items CASCADE;
CREATE OR REPLACE VIEW public.vw_mod_crm_quote_items AS
SELECT * FROM mod_crm.mod_crm_quote_items;
ALTER VIEW public.vw_mod_crm_quote_items SET (security_invoker = true);

-- Grant perms
GRANT SELECT ON public.vw_mod_finance_bank_accounts TO authenticated;
GRANT SELECT ON public.vw_mod_crm_quotes TO authenticated;
GRANT SELECT ON public.vw_mod_crm_quote_items TO authenticated;
