-- Tornar o bucket hr-employee-documents público para permitir visualização/download
UPDATE storage.buckets 
SET public = true 
WHERE id = 'hr-employee-documents';

-- Garantir políticas de acesso adequadas ao bucket
-- Política para SELECT (visualizar) - Usuários autenticados podem ver documentos da sua empresa
DROP POLICY IF EXISTS "Authenticated users can view hr documents" ON storage.objects;
CREATE POLICY "Authenticated users can view hr documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'hr-employee-documents');

-- Política para INSERT (upload) - Usuários autenticados podem fazer upload
DROP POLICY IF EXISTS "Authenticated users can upload hr documents" ON storage.objects;
CREATE POLICY "Authenticated users can upload hr documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hr-employee-documents');

-- Política para DELETE - Usuários autenticados podem deletar documentos
DROP POLICY IF EXISTS "Authenticated users can delete hr documents" ON storage.objects;
CREATE POLICY "Authenticated users can delete hr documents"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'hr-employee-documents');