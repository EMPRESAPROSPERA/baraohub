-- DOF documents: leitura restrita a dono, admin ou mesma empresa do dono
DROP POLICY IF EXISTS "dof_documents_authenticated_read" ON storage.objects;

CREATE POLICY "dof_documents_company_read"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'dof-documents'
  AND (
    owner = auth.uid()
    OR public.core_is_admin_or_superadmin()
    OR EXISTS (
      SELECT 1
      FROM core.core_user_companies uc_self
      JOIN core.core_user_companies uc_owner ON uc_owner.company_id = uc_self.company_id
      WHERE uc_self.user_id = auth.uid()
        AND uc_owner.user_id = storage.objects.owner
    )
  )
);

-- Quotations bucket: exige dono, admin ou mesma empresa do dono
DROP POLICY IF EXISTS "Authenticated users can select quotations" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update quotations" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete quotations" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can insert quotations" ON storage.objects;

CREATE POLICY "quotations_insert_owner"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'quotations' AND owner = auth.uid());

CREATE POLICY "quotations_select_company"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'quotations'
  AND (
    owner = auth.uid()
    OR public.core_is_admin_or_superadmin()
    OR EXISTS (
      SELECT 1
      FROM core.core_user_companies uc_self
      JOIN core.core_user_companies uc_owner ON uc_owner.company_id = uc_self.company_id
      WHERE uc_self.user_id = auth.uid()
        AND uc_owner.user_id = storage.objects.owner
    )
  )
);

CREATE POLICY "quotations_update_company"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'quotations'
  AND (owner = auth.uid() OR public.core_is_admin_or_superadmin())
)
WITH CHECK (bucket_id = 'quotations');

CREATE POLICY "quotations_delete_company"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'quotations'
  AND (owner = auth.uid() OR public.core_is_admin_or_superadmin())
);