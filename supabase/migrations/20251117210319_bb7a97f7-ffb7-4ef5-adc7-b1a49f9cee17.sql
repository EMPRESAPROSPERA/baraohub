-- Ensure bucket exists
insert into storage.buckets (id, name, public)
values ('dof-documents','dof-documents', true)
on conflict (id) do nothing;

-- Create policies only if they don't already exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read dof-documents'
  ) THEN
    CREATE POLICY "Public read dof-documents"
    ON storage.objects
    FOR SELECT
    USING (bucket_id = 'dof-documents');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated upload dof-documents'
  ) THEN
    CREATE POLICY "Authenticated upload dof-documents"
    ON storage.objects
    FOR INSERT
    WITH CHECK (bucket_id = 'dof-documents' AND auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated update dof-documents'
  ) THEN
    CREATE POLICY "Authenticated update dof-documents"
    ON storage.objects
    FOR UPDATE
    USING (bucket_id = 'dof-documents' AND auth.role() = 'authenticated');
  END IF;
END $$;