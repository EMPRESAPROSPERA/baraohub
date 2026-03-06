-- Fix RLS Policy for campaigns table to use hub_company_id (multi-tenant standard)
-- This resolves the 406 "Not Acceptable" error when creating marketing campaigns
-- Root cause: RLS policy was validating legacy company_id instead of hub_company_id

-- Enable RLS on campaigns table
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

-- Drop conflicting policies
DROP POLICY IF EXISTS "Users can access data from their company" ON public.campaigns;
DROP POLICY IF EXISTS "Users can access campaigns from their company" ON public.campaigns;

-- Create new policies using hub_company_id (multi-tenant standard)
-- SELECT policy: Users can view campaigns from their assigned companies
CREATE POLICY "Users can view campaigns from their hub company"
  ON public.campaigns FOR SELECT
  USING (
    hub_company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
  );

-- INSERT policy: Users can create campaigns for their assigned companies
CREATE POLICY "Users can insert campaigns for their hub company"
  ON public.campaigns FOR INSERT
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
  );

-- UPDATE policy: Users can update campaigns from their assigned companies
CREATE POLICY "Users can update campaigns from their hub company"
  ON public.campaigns FOR UPDATE
  USING (
    hub_company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
  );

-- DELETE policy: Users can delete campaigns from their assigned companies
CREATE POLICY "Users can delete campaigns from their hub company"
  ON public.campaigns FOR DELETE
  USING (
    hub_company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
  );

-- Log the migration
COMMENT ON TABLE public.campaigns IS 'Marketing campaigns - RLS policy updated to use hub_company_id on 2026-03-06';
