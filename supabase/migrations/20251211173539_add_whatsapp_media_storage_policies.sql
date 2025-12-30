-- Adicionar políticas RLS para o bucket whatsapp-media
-- Permite que usuários autenticados acessem mídias do WhatsApp

-- Política: Usuários autenticados podem visualizar mídias do WhatsApp
CREATE POLICY "Authenticated users can view whatsapp media"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'whatsapp-media');

-- Política: Usuários autenticados podem fazer upload de mídias do WhatsApp
CREATE POLICY "Authenticated users can upload whatsapp media"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'whatsapp-media');

-- Política: Usuários autenticados podem atualizar mídias do WhatsApp
CREATE POLICY "Authenticated users can update whatsapp media"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'whatsapp-media')
WITH CHECK (bucket_id = 'whatsapp-media');

-- Política: Usuários autenticados podem deletar mídias do WhatsApp
CREATE POLICY "Authenticated users can delete whatsapp media"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'whatsapp-media');























