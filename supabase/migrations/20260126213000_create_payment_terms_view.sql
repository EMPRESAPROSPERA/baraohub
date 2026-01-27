-- Migration: Create vw_mod_finance_payment_terms
-- Author: Antigravity
-- Date: 2026-01-26
-- Description: Exposes mod_finance.payment_terms via a public view to follow generic architecture.

CREATE OR REPLACE VIEW public.vw_mod_finance_payment_terms AS 
SELECT * FROM mod_finance.payment_terms;

-- Grant permissions
GRANT SELECT ON public.vw_mod_finance_payment_terms TO authenticated, service_role, anon;
