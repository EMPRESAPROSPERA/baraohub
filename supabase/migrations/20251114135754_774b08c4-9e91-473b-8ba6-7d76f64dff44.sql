-- Criar bucket para documentos de funcionários
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hr-employee-documents',
  'hr-employee-documents',
  false,
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/png', 'image/jpg', 'image/webp', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
);

-- Políticas RLS para o bucket
CREATE POLICY "Usuários autenticados podem visualizar documentos de sua empresa"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'hr-employee-documents' 
  AND (storage.foldername(name))[1] IN (
    SELECT company_id::text 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Usuários autenticados podem fazer upload de documentos de sua empresa"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'hr-employee-documents'
  AND (storage.foldername(name))[1] IN (
    SELECT company_id::text 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Usuários autenticados podem atualizar documentos de sua empresa"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'hr-employee-documents'
  AND (storage.foldername(name))[1] IN (
    SELECT company_id::text 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Usuários autenticados podem deletar documentos de sua empresa"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'hr-employee-documents'
  AND (storage.foldername(name))[1] IN (
    SELECT company_id::text 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);