-- Fix bank_accounts multi-tenancy: standardize to hub_company_id (Opção 2)
-- Status: Implemented 2026-03-09
-- Objective: Replace RLS policies based on company_id with hub_company_id
--            Ensure hub_company_id is always populated
--            Align with project multi-tenancy standard

-- ============================================================================
-- STEP 1: Populate hub_company_id for any NULL values
-- ============================================================================
UPDATE public.bank_accounts ba
SET hub_company_id = c.hub_company_id
FROM profiles p
JOIN core_hub_companies c ON c.id = p.company_id
WHERE ba.hub_company_id IS NULL
  AND p.company_id = ba.company_id;

-- ============================================================================
-- STEP 2: Update RLS Policies to use hub_company_id
-- ============================================================================

-- Drop old policies based on company_id
DROP POLICY IF EXISTS "Users can access bank_accounts from their company" ON public.bank_accounts;
DROP POLICY IF EXISTS "Admins can access all bank_accounts" ON public.bank_accounts;
DROP POLICY IF EXISTS "Only financial managers can create bank accounts" ON public.bank_accounts;

-- Create new policies based on hub_company_id (standard pattern)
CREATE POLICY "bank_accounts_select_company_isolation" ON public.bank_accounts
  FOR SELECT
  USING (
    hub_company_id = (SELECT (auth.jwt() -> 'company_id')::uuid)
  );

CREATE POLICY "bank_accounts_insert_authorized_roles" ON public.bank_accounts
  FOR INSERT WITH CHECK (
    hub_company_id = (SELECT (auth.jwt() -> 'company_id')::uuid)
    AND public.user_has_role(ARRAY['gerente_financeiro', 'gerente_geral', 'admin_grupo', 'superadmin'])
  );

CREATE POLICY "bank_accounts_update_authorized_roles" ON public.bank_accounts
  FOR UPDATE
  USING (
    hub_company_id = (SELECT (auth.jwt() -> 'company_id')::uuid)
    AND public.user_has_role(ARRAY['gerente_financeiro', 'gerente_geral', 'admin_grupo', 'superadmin'])
  )
  WITH CHECK (
    hub_company_id = (SELECT (auth.jwt() -> 'company_id')::uuid)
  );

CREATE POLICY "bank_accounts_delete_authorized_roles" ON public.bank_accounts
  FOR DELETE
  USING (
    hub_company_id = (SELECT (auth.jwt() -> 'company_id')::uuid)
    AND public.user_has_role(ARRAY['gerente_financeiro', 'gerente_geral', 'admin_grupo', 'superadmin'])
  );

-- ============================================================================
-- STEP 3: Update view to ensure hub_company_id is visible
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
  is_active,
  created_at,
  updated_at
FROM public.bank_accounts
ORDER BY bank_name;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_finance_bank_accounts TO authenticated;
GRANT SELECT ON public.vw_mod_finance_bank_accounts TO service_role;

-- ============================================================================
-- STEP 4: Add migration metadata comment
-- ============================================================================
COMMENT ON TABLE public.bank_accounts IS
  'Bank account configuration. Multi-tenancy: Uses hub_company_id (primary) and company_id (DEPRECATED). Migration 20260309000000 standardizes to hub_company_id pattern.';

COMMENT ON COLUMN public.bank_accounts.company_id IS
  'DEPRECATED: Use hub_company_id instead. Retained for backwards compatibility during transition.';
