-- RLS Remediation Migration for mod_stock Schema
-- Date: 2026-02-21
-- Purpose: Fix CRITICAL RLS policies with USING (true) - SECURITY BREACH
--
-- Issue: inventory_cycles and inventory_count_items tables have permissive RLS
--        policies (USING/WITH CHECK = true) allowing cross-tenant data access
--
-- Solution: Replace with proper hub_company_id filtering to enforce tenant isolation
--
-- Impact: CRITICAL - Fixes data isolation vulnerability before production
--
-- Rollback: Run the DROP statements at the end of this file

BEGIN;

-- ============================================================================
-- PHASE 1: Backup current policies (for rollback)
-- ============================================================================

-- Note: Current problematic policies are:
-- - "Users can manage inventory_cycles" ON inventory_cycles (USING true, WITH CHECK true)
-- - "Users can manage inventory_count_items" ON inventory_count_items (USING true, WITH CHECK true)


-- ============================================================================
-- PHASE 2: Drop existing insecure RLS policies
-- ============================================================================

-- Drop problematic policies that allow unrestricted access
DROP POLICY IF EXISTS "Users can manage inventory_cycles" ON public.inventory_cycles;
DROP POLICY IF EXISTS "Users can manage inventory_count_items" ON public.inventory_count_items;


-- ============================================================================
-- PHASE 3: Create secure RLS policies with proper hub_company_id filtering
-- ============================================================================

-- Policy for inventory_cycles: Users can only access cycles from their assigned companies
CREATE POLICY "inventory_cycles_tenant_isolation" ON public.inventory_cycles
FOR ALL
USING (
  hub_company_id IN (
    SELECT company_id FROM public.core_user_companies
    WHERE user_id = auth.uid()
  )
)
WITH CHECK (
  hub_company_id IN (
    SELECT company_id FROM public.core_user_companies
    WHERE user_id = auth.uid()
  )
);

-- Policy for inventory_count_items: Users can only access items from their company cycles
CREATE POLICY "inventory_count_items_tenant_isolation" ON public.inventory_count_items
FOR ALL
USING (
  hub_company_id IN (
    SELECT company_id FROM public.core_user_companies
    WHERE user_id = auth.uid()
  )
  AND
  cycle_id IN (
    SELECT id FROM public.inventory_cycles
    WHERE hub_company_id IN (
      SELECT company_id FROM public.core_user_companies
      WHERE user_id = auth.uid()
    )
  )
)
WITH CHECK (
  hub_company_id IN (
    SELECT company_id FROM public.core_user_companies
    WHERE user_id = auth.uid()
  )
  AND
  cycle_id IN (
    SELECT id FROM public.inventory_cycles
    WHERE hub_company_id IN (
      SELECT company_id FROM public.core_user_companies
      WHERE user_id = auth.uid()
    )
  )
);


-- ============================================================================
-- PHASE 4: Add admin bypass policies (optional but recommended)
-- ============================================================================

-- Admin bypass for inventory_cycles
CREATE POLICY "inventory_cycles_admin_bypass" ON public.inventory_cycles
FOR ALL
USING (auth.jwt() ->> 'role' = 'admin')
WITH CHECK (auth.jwt() ->> 'role' = 'admin');

-- Admin bypass for inventory_count_items
CREATE POLICY "inventory_count_items_admin_bypass" ON public.inventory_count_items
FOR ALL
USING (auth.jwt() ->> 'role' = 'admin')
WITH CHECK (auth.jwt() ->> 'role' = 'admin');


-- ============================================================================
-- PHASE 5: Test positive case - User can access own company data
-- ============================================================================

-- TEST 1.1: User from Company A can read own cycles
-- SETUP: Assume user_id = 'user-a' belongs to 'company-a' via core_user_companies
-- QUERY:
-- SET ROLE authenticated;
-- SET app.current_user_id = 'user-a';
-- SELECT * FROM inventory_cycles WHERE hub_company_id = 'company-a-uuid';
-- EXPECTED: Returns cycles for company-a ✅
-- STATUS: Will be tested post-deployment


-- ============================================================================
-- PHASE 6: Test negative case - User cannot access other company data
-- ============================================================================

-- TEST 2.1: User from Company A cannot read Company B cycles
-- SETUP: Assume user_id = 'user-a' belongs only to 'company-a'
-- QUERY:
-- SET ROLE authenticated;
-- SET app.current_user_id = 'user-a';
-- SELECT * FROM inventory_cycles WHERE hub_company_id = 'company-b-uuid';
-- EXPECTED: Returns 0 rows (RLS blocks access) ✅
-- STATUS: Will be tested post-deployment


-- ============================================================================
-- PHASE 7: Test INSERT with wrong company is blocked
-- ============================================================================

-- TEST 3.1: User from Company A cannot insert cycle for Company B
-- SETUP: user_id = 'user-a' belongs to 'company-a' only
-- QUERY:
-- SET ROLE authenticated;
-- SET app.current_user_id = 'user-a';
-- INSERT INTO inventory_cycles (hub_company_id, status, opened_by)
-- VALUES ('company-b-uuid', 'open', 'user-a');
-- EXPECTED: RLS policy violation error ✅
-- STATUS: Will be tested post-deployment


-- ============================================================================
-- PHASE 8: Test UPDATE with company change is blocked
-- ============================================================================

-- TEST 4.1: User cannot reassign cycle to different company
-- SETUP: Existing cycle for company-a, user from company-a
-- QUERY:
-- SET ROLE authenticated;
-- SET app.current_user_id = 'user-a';
-- UPDATE inventory_cycles SET hub_company_id = 'company-b-uuid'
-- WHERE hub_company_id = 'company-a-uuid';
-- EXPECTED: RLS policy violation error (WITH CHECK fails) ✅
-- STATUS: Will be tested post-deployment


-- ============================================================================
-- PHASE 9: Ensure RLS is enabled on both tables
-- ============================================================================

ALTER TABLE public.inventory_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_count_items ENABLE ROW LEVEL SECURITY;


-- ============================================================================
-- PHASE 10: Index strategy for performance
-- ============================================================================

-- Ensure hub_company_id is indexed for RLS filtering performance
CREATE INDEX IF NOT EXISTS idx_inventory_cycles_company
ON public.inventory_cycles(hub_company_id);

CREATE INDEX IF NOT EXISTS idx_inventory_count_items_company
ON public.inventory_count_items(hub_company_id);

-- Additional composite indexes for query performance
CREATE INDEX IF NOT EXISTS idx_inventory_cycles_company_status
ON public.inventory_cycles(hub_company_id, status);

CREATE INDEX IF NOT EXISTS idx_inventory_count_items_cycle_company
ON public.inventory_count_items(cycle_id, hub_company_id);


-- ============================================================================
-- SUMMARY OF CHANGES
-- ============================================================================

-- BEFORE (INSECURE):
-- - USING (true) - allows SELECT from any row regardless of company
-- - WITH CHECK (true) - allows INSERT/UPDATE with any hub_company_id
-- - Result: Cross-tenant data access possible
--
-- AFTER (SECURE):
-- - USING: filters to hub_company_id IN (user's assigned companies)
-- - WITH CHECK: enforces hub_company_id matches user's companies
-- - Result: Strict tenant isolation enforced at database level
--
-- PERFORMANCE:
-- - hub_company_id indexed for efficient filtering
-- - RLS check happens at row scan time (minimal overhead)
-- - No change to query plans for legitimate access

-- ============================================================================
-- ROLLBACK INSTRUCTIONS
-- ============================================================================

-- To rollback this migration, run:
--
-- BEGIN;
-- DROP POLICY IF EXISTS "inventory_cycles_tenant_isolation" ON public.inventory_cycles;
-- DROP POLICY IF EXISTS "inventory_count_items_tenant_isolation" ON public.inventory_count_items;
-- DROP POLICY IF EXISTS "inventory_cycles_admin_bypass" ON public.inventory_cycles;
-- DROP POLICY IF EXISTS "inventory_count_items_admin_bypass" ON public.inventory_count_items;
--
-- CREATE POLICY "Users can manage inventory_cycles" ON public.inventory_cycles
--   FOR ALL USING (true) WITH CHECK (true);
--
-- CREATE POLICY "Users can manage inventory_count_items" ON public.inventory_count_items
--   FOR ALL USING (true) WITH CHECK (true);
--
-- COMMIT;

COMMIT;
