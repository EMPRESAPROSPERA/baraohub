-- Deprecate company_id in bank_accounts (Opção 3: Phase 1)
-- Status: Implemented 2026-03-09
-- Objective: Make company_id nullable as first step toward removal
--            Ensures new records can be created with only hub_company_id
--            Allows gradual migration of legacy data

-- ============================================================================
-- STEP 1: Make company_id nullable
-- ============================================================================
ALTER TABLE public.bank_accounts
  ALTER COLUMN company_id DROP NOT NULL;

-- ============================================================================
-- STEP 2: Add deprecation comment
-- ============================================================================
COMMENT ON COLUMN public.bank_accounts.company_id IS
  'DEPRECATED (v2025-03-09): Use hub_company_id instead. This column will be removed in the next major version.
   Retained for backwards compatibility and data migration purposes only. All new records should use hub_company_id exclusively.';

-- ============================================================================
-- STEP 3: Document the deprecation in table metadata
-- ============================================================================
COMMENT ON TABLE public.bank_accounts IS
  'Bank account configuration. Multi-tenancy: Standardized to hub_company_id (primary).
   company_id is deprecated as of 2026-03-09 and will be removed in a future release.
   Ensure all new code uses hub_company_id exclusively.';
