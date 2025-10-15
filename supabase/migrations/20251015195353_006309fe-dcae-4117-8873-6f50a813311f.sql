-- Criar bucket para armazenar criativos de marketing
INSERT INTO storage.buckets (id, name, public)
VALUES ('marketing-creatives', 'marketing-creatives', true)
ON CONFLICT (id) DO NOTHING;

-- Criar políticas RLS para o bucket de criativos
CREATE POLICY "Usuários autenticados podem visualizar criativos"
ON storage.objects FOR SELECT
USING (bucket_id = 'marketing-creatives' AND auth.role() = 'authenticated');

CREATE POLICY "Usuários autenticados podem fazer upload de criativos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'marketing-creatives' AND auth.role() = 'authenticated');

CREATE POLICY "Usuários podem deletar seus próprios criativos"
ON storage.objects FOR DELETE
USING (bucket_id = 'marketing-creatives' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Adicionar campos de links e ferramentas ao content_mining_results se a tabela existir
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'content_mining_results') THEN
    ALTER TABLE content_mining_results 
    ADD COLUMN IF NOT EXISTS reference_links TEXT[],
    ADD COLUMN IF NOT EXISTS tools TEXT[];
  END IF;
END $$;

-- Adicionar campo para solicitação de alterações nos criativos
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'generated_creatives') THEN
    ALTER TABLE generated_creatives 
    ADD COLUMN IF NOT EXISTS modification_request TEXT,
    ADD COLUMN IF NOT EXISTS carousel_images TEXT[],
    ADD COLUMN IF NOT EXISTS video_url TEXT;
  END IF;
END $$;