-- 1) dim_candidatos: remove leitura irrestrita
DROP POLICY IF EXISTS "dim_candidatos_authenticated_read" ON public.dim_candidatos;

CREATE POLICY "dim_candidatos_admin_read"
ON public.dim_candidatos
FOR SELECT
TO authenticated
USING (
  auth.uid() IN (
    SELECT p.user_id FROM core.profiles_legacy_archive p
    WHERE p.role = ANY (ARRAY['admin_grupo'::user_role, 'superadmin'::user_role])
      AND p.status = 'approved'::user_status
  )
);

-- 2) storage bucket "resumes": exige propriedade do arquivo ou perfil de RH aprovado
DROP POLICY IF EXISTS "Authenticated users can view resumes" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update resumes" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete resumes" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload resumes" ON storage.objects;

CREATE POLICY "resumes_select_owner_or_hr"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'resumes'
  AND (
    owner = auth.uid()
    OR auth.uid() IN (
      SELECT p.user_id FROM core.profiles_legacy_archive p
      WHERE p.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])
        AND p.status = 'approved'::user_status
    )
  )
);

CREATE POLICY "resumes_insert_owner_or_hr"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'resumes'
  AND (
    owner = auth.uid()
    OR auth.uid() IN (
      SELECT p.user_id FROM core.profiles_legacy_archive p
      WHERE p.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])
        AND p.status = 'approved'::user_status
    )
  )
);

CREATE POLICY "resumes_update_owner_or_hr"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'resumes'
  AND (
    owner = auth.uid()
    OR auth.uid() IN (
      SELECT p.user_id FROM core.profiles_legacy_archive p
      WHERE p.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])
        AND p.status = 'approved'::user_status
    )
  )
);

CREATE POLICY "resumes_delete_owner_or_hr"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'resumes'
  AND (
    owner = auth.uid()
    OR auth.uid() IN (
      SELECT p.user_id FROM core.profiles_legacy_archive p
      WHERE p.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])
        AND p.status = 'approved'::user_status
    )
  )
);