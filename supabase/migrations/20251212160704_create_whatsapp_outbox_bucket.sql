-- Criar bucket whatsapp_outbox para armazenar mídias enviadas via WhatsApp
-- Este bucket é usado para armazenar temporariamente arquivos antes de enviar via N8N

-- Criar o bucket se não existir
INSERT INTO storage.buckets (id, name, public)
VALUES ('whatsapp_outbox', 'whatsapp_outbox', true)
ON CONFLICT (id) DO NOTHING;

-- Criar políticas apenas se não existirem
DO $$
BEGIN
  -- Política: Acesso público de leitura (necessário para o N8N baixar a imagem)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Public read whatsapp_outbox'
  ) THEN
    CREATE POLICY "Public read whatsapp_outbox"
    ON storage.objects
    FOR SELECT
    USING (bucket_id = 'whatsapp_outbox');
  END IF;

  -- Política: Upload para usuários autenticados
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Authenticated upload whatsapp_outbox'
  ) THEN
    CREATE POLICY "Authenticated upload whatsapp_outbox"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'whatsapp_outbox');
  END IF;

  -- Política: Atualização para usuários autenticados
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Authenticated update whatsapp_outbox'
  ) THEN
    CREATE POLICY "Authenticated update whatsapp_outbox"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (bucket_id = 'whatsapp_outbox')
    WITH CHECK (bucket_id = 'whatsapp_outbox');
  END IF;

  -- Política: Deleção para usuários autenticados
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Authenticated delete whatsapp_outbox'
  ) THEN
    CREATE POLICY "Authenticated delete whatsapp_outbox"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (bucket_id = 'whatsapp_outbox');
  END IF;
END $$;

