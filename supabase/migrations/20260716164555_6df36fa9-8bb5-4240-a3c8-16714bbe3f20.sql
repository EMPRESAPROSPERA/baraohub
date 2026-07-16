
-- =====================================================================
-- SECURITY FIXES: storage RLS + audit_logs + SECURITY DEFINER hardening
-- =====================================================================

-- ----- 1. audit_logs INSERT policy: restrict to authenticated + tenant
DROP POLICY IF EXISTS "Users can insert audit logs" ON public.audit_logs;
CREATE POLICY "audit_logs_authenticated_insert"
  ON public.audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      hub_company_id IS NULL
      OR hub_company_id IN (
        SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid()
      )
      OR EXISTS (
        SELECT 1 FROM core.profiles
        WHERE profiles.user_id = auth.uid()
          AND profiles.role = ANY (ARRAY['superadmin'::core_user_role,'admin'::core_user_role])
      )
    )
  );

-- ----- 2. DOF documents: remove public/redundant policies, use ownership
DROP POLICY IF EXISTS "Documentos DOF são públicos" ON storage.objects;
DROP POLICY IF EXISTS "Public read dof-documents" ON storage.objects;
DROP POLICY IF EXISTS "Ver documentos DOF" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update dof-documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload dof-documents" ON storage.objects;
DROP POLICY IF EXISTS "Deletar documentos DOF" ON storage.objects;
DROP POLICY IF EXISTS "Upload documentos DOF" ON storage.objects;
DROP POLICY IF EXISTS "Usuários podem atualizar seus próprios documentos DOF" ON storage.objects;
DROP POLICY IF EXISTS "Usuários podem deletar seus próprios documentos DOF" ON storage.objects;
DROP POLICY IF EXISTS "Usuários podem fazer upload de documentos DOF" ON storage.objects;

CREATE POLICY "dof_documents_authenticated_read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'dof-documents');

CREATE POLICY "dof_documents_owner_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'dof-documents' AND owner = auth.uid());

CREATE POLICY "dof_documents_owner_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'dof-documents' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()))
  WITH CHECK (bucket_id = 'dof-documents');

CREATE POLICY "dof_documents_owner_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'dof-documents' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()));

-- ----- 3. HR employee documents: owner/admin only
DROP POLICY IF EXISTS "Authenticated users can delete hr documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload hr documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view hr documents" ON storage.objects;

CREATE POLICY "hr_docs_owner_or_admin_read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'hr-employee-documents' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()));

CREATE POLICY "hr_docs_owner_or_admin_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'hr-employee-documents' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()));

CREATE POLICY "hr_docs_owner_or_admin_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'hr-employee-documents' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()))
  WITH CHECK (bucket_id = 'hr-employee-documents');

CREATE POLICY "hr_docs_owner_or_admin_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'hr-employee-documents' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()));

-- ----- 4. product-images: writes restricted to owner; drop duplicate SELECT
DROP POLICY IF EXISTS "Authenticated users can delete their product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Public Access for Product Images Select" ON storage.objects;
-- Keep "Product images are publicly accessible" for public URL fetch.

CREATE POLICY "product_images_owner_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND owner = auth.uid());

CREATE POLICY "product_images_owner_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()))
  WITH CHECK (bucket_id = 'product-images');

CREATE POLICY "product_images_owner_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()));

-- ----- 5. whatsapp-media: owner scoped
DROP POLICY IF EXISTS "Authenticated users can delete whatsapp media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update whatsapp media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload whatsapp media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view whatsapp media" ON storage.objects;

CREATE POLICY "wa_media_owner_read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'whatsapp-media' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()));

CREATE POLICY "wa_media_owner_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'whatsapp-media' AND owner = auth.uid());

CREATE POLICY "wa_media_owner_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'whatsapp-media' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()))
  WITH CHECK (bucket_id = 'whatsapp-media');

CREATE POLICY "wa_media_owner_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'whatsapp-media' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()));

-- ----- 6. whatsapp_outbox: owner scoped
DROP POLICY IF EXISTS "Authenticated delete whatsapp_outbox" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read whatsapp_outbox" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update whatsapp_outbox" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload whatsapp_outbox" ON storage.objects;

CREATE POLICY "wa_outbox_owner_read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'whatsapp_outbox' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()));

CREATE POLICY "wa_outbox_owner_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'whatsapp_outbox' AND owner = auth.uid());

CREATE POLICY "wa_outbox_owner_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'whatsapp_outbox' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()))
  WITH CHECK (bucket_id = 'whatsapp_outbox');

CREATE POLICY "wa_outbox_owner_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'whatsapp_outbox' AND (owner = auth.uid() OR public.core_is_admin_or_superadmin()));

-- ----- 7. SECURITY DEFINER hardening: revoke EXECUTE from anon/PUBLIC
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.prosecdef=true
      AND p.proname NOT IN ('core_handle_new_user')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM PUBLIC, anon;', r.nspname, r.proname, r.args);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %I.%I(%s) TO authenticated, service_role;', r.nspname, r.proname, r.args);
  END LOOP;
END$$;

-- ----- 8. Add search_path to public functions missing it
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.proconfig IS NULL AND p.prokind='f'
      AND p.proname NOT IN ('unaccent','unaccent_init','unaccent_lexize')
  LOOP
    BEGIN
      EXECUTE format('ALTER FUNCTION %I.%I(%s) SET search_path = public, pg_catalog;', r.nspname, r.proname, r.args);
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'skip %(%): %', r.proname, r.args, SQLERRM;
    END;
  END LOOP;
END$$;
