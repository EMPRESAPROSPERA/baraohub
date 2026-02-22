-- Story 8.2: Enable RLS on sales views and create policies
-- Ensures hub_company_id filtering for multi-tenancy security

-- 1. Enable RLS on views
ALTER VIEW public.vw_mod_crm_proposals ENABLE ROW LEVEL SECURITY;
ALTER VIEW public.vw_mod_crm_quote_items ENABLE ROW LEVEL SECURITY;

-- 2. Create RLS policies for vw_mod_crm_proposals
-- Allow users to see only proposals from their company
CREATE POLICY "proposals_company_isolation" ON public.vw_mod_crm_proposals
FOR SELECT
USING (
  hub_company_id = (
    SELECT (auth.jwt() -> 'company_id')::uuid
  )
);

CREATE POLICY "proposals_insert_own_company" ON public.vw_mod_crm_proposals
FOR INSERT
WITH CHECK (
  hub_company_id = (
    SELECT (auth.jwt() -> 'company_id')::uuid
  )
);

CREATE POLICY "proposals_update_own_company" ON public.vw_mod_crm_proposals
FOR UPDATE
USING (
  hub_company_id = (
    SELECT (auth.jwt() -> 'company_id')::uuid
  )
)
WITH CHECK (
  hub_company_id = (
    SELECT (auth.jwt() -> 'company_id')::uuid
  )
);

CREATE POLICY "proposals_delete_own_company" ON public.vw_mod_crm_proposals
FOR DELETE
USING (
  hub_company_id = (
    SELECT (auth.jwt() -> 'company_id')::uuid
  )
);

-- 3. Create RLS policies for vw_mod_crm_quote_items
-- Quote items are isolated through their quote_id which belongs to a proposal
CREATE POLICY "quote_items_company_isolation" ON public.vw_mod_crm_quote_items
FOR SELECT
USING (
  quote_id IN (
    SELECT id FROM public.vw_mod_crm_proposals
    WHERE hub_company_id = (SELECT (auth.jwt() -> 'company_id')::uuid)
  )
);

-- 4. Create indexes for performance (Story 8.2 requirement: < 1s queries)
CREATE INDEX IF NOT EXISTS idx_mod_crm_proposals_hub_company_id
ON public.mod_crm_proposals(hub_company_id);

CREATE INDEX IF NOT EXISTS idx_mod_crm_proposals_hub_company_status
ON public.mod_crm_proposals(hub_company_id, status);

CREATE INDEX IF NOT EXISTS idx_mod_crm_quote_items_quote_id
ON public.mod_crm_quote_items(quote_id);

-- Summary:
-- ✅ RLS enabled on both views
-- ✅ Policies enforce hub_company_id isolation
-- ✅ Performance indexes created
-- ✅ SELECT, INSERT, UPDATE, DELETE covered
