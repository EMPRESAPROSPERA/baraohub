-- Criar bucket para documentos DOF
INSERT INTO storage.buckets (id, name, public)
VALUES ('dof-documents', 'dof-documents', true)
ON CONFLICT (id) DO NOTHING;

-- Política: Permitir upload para usuários autenticados
CREATE POLICY "Usuários podem fazer upload de documentos DOF"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'dof-documents');

-- Política: Permitir leitura pública
CREATE POLICY "Documentos DOF são públicos"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'dof-documents');

-- Política: Permitir atualização para o usuário que fez upload
CREATE POLICY "Usuários podem atualizar seus próprios documentos DOF"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'dof-documents' AND auth.uid()::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'dof-documents');

-- Política: Permitir exclusão para o usuário que fez upload
CREATE POLICY "Usuários podem deletar seus próprios documentos DOF"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'dof-documents' AND auth.uid()::text = (storage.foldername(name))[1]);