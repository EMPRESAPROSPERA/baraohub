-- Add initial_balance field to vw_mod_finance_bank_accounts view
-- Status: Hotfix for missing field in view
-- Issue: Frontend expects initial_balance field but view was not returning it

-- ============================================================================
-- STEP 1: Recreate view with initial_balance field
-- ============================================================================
DROP VIEW IF EXISTS public.vw_mod_finance_bank_accounts CASCADE;

CREATE OR REPLACE VIEW public.vw_mod_finance_bank_accounts
  WITH (security_invoker = true) AS
SELECT
  id,
  hub_company_id,
  company_id,  -- Keep for backwards compatibility (DEPRECATED)
  bank_name,
  account_number,
  account_holder_name,
  bank_code,
  branch_code,
  account_type,
  current_balance,
  initial_balance,  -- ADDED: Frontend needs this field
  is_active,
  created_at,
  updated_at
FROM public.bank_accounts
ORDER BY bank_name;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_finance_bank_accounts TO authenticated;
GRANT SELECT ON public.vw_mod_finance_bank_accounts TO service_role;

-- ============================================================================
-- STEP 2: Ensure initial_balance column exists in base table
-- ============================================================================
-- Note: If column doesn't exist, you may need to add it manually:
-- ALTER TABLE public.bank_accounts ADD COLUMN initial_balance NUMERIC DEFAULT 0;
-- Then run: UPDATE public.bank_accounts SET initial_balance = current_balance WHERE initial_balance IS NULL;
