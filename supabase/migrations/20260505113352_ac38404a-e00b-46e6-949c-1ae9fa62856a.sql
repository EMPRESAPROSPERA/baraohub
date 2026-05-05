
-- 1. Fix scheduled_posts (public + mod_marketing) - remove overly permissive SELECT
DROP POLICY IF EXISTS "Users can view scheduled posts for their company" ON public.scheduled_posts;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_marketing.scheduled_posts;

CREATE POLICY "scheduled_posts_select_company"
ON public.scheduled_posts FOR SELECT
TO authenticated
USING (
  hub_company_id IN (SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM core.profiles WHERE user_id = auth.uid() AND role = ANY (ARRAY['superadmin'::core_user_role,'admin'::core_user_role]))
);

CREATE POLICY "scheduled_posts_company_isolation"
ON mod_marketing.scheduled_posts FOR ALL
TO authenticated
USING (
  hub_company_id IN (SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM core.profiles WHERE user_id = auth.uid() AND role = ANY (ARRAY['superadmin'::core_user_role,'admin'::core_user_role]))
)
WITH CHECK (
  hub_company_id IN (SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM core.profiles WHERE user_id = auth.uid() AND role = ANY (ARRAY['superadmin'::core_user_role,'admin'::core_user_role]))
);

-- 2. Fix mod_erp_stock_dof_files - require company isolation via parent lote
DROP POLICY IF EXISTS "Enable access to authenticated users" ON public.mod_erp_stock_dof_files;

CREATE POLICY "mod_erp_stock_dof_files_hub_isolation"
ON public.mod_erp_stock_dof_files FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.mod_erp_stock_dof_lotes l
    WHERE l.id = mod_erp_stock_dof_files.dof_lote_id
      AND (l.hub_company_id IN (SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid())
           OR EXISTS (SELECT 1 FROM core.profiles WHERE user_id = auth.uid() AND role = ANY (ARRAY['superadmin'::core_user_role,'admin'::core_user_role])))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.mod_erp_stock_dof_lotes l
    WHERE l.id = mod_erp_stock_dof_files.dof_lote_id
      AND (l.hub_company_id IN (SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid())
           OR EXISTS (SELECT 1 FROM core.profiles WHERE user_id = auth.uid() AND role = ANY (ARRAY['superadmin'::core_user_role,'admin'::core_user_role])))
  )
);

-- 3. Enable RLS on dim_candidatos and restrict to authenticated
ALTER TABLE public.dim_candidatos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dim_candidatos_authenticated_read"
ON public.dim_candidatos FOR SELECT
TO authenticated
USING (true);

-- 4. Fix audit_logs - remove permissive USING true SELECT
DROP POLICY IF EXISTS "Users can view audit logs for their company" ON public.audit_logs;
-- audit_logs_hub_isolation already provides scoped access

-- 5. Lock down whatsapp_outbox bucket
UPDATE storage.buckets SET public = false WHERE id = 'whatsapp_outbox';
DROP POLICY IF EXISTS "Public read whatsapp_outbox" ON storage.objects;
CREATE POLICY "Authenticated read whatsapp_outbox"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'whatsapp_outbox');

-- 6. Lock down hr-employee-documents bucket
UPDATE storage.buckets SET public = false WHERE id = 'hr-employee-documents';
-- existing SELECT policy already requires authenticated; bucket no longer public
