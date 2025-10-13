-- Tabela para armazenar resultados de garimpo de conteúdo
CREATE TABLE public.content_mining_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  user_id UUID NOT NULL,
  search_term TEXT NOT NULL,
  results JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.content_mining_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can access content_mining from their company"
  ON public.content_mining_results
  FOR ALL
  USING (company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid()));

-- Tabela para armazenar criativos gerados
CREATE TABLE public.generated_creatives (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  user_id UUID NOT NULL,
  creative_type TEXT NOT NULL,
  format TEXT NOT NULL,
  description TEXT NOT NULL,
  style TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.generated_creatives ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can access generated_creatives from their company"
  ON public.generated_creatives
  FOR ALL
  USING (company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid()));

-- Criar bucket para criativos de marketing
INSERT INTO storage.buckets (id, name, public) 
VALUES ('marketing-creatives', 'marketing-creatives', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas para o bucket de criativos
CREATE POLICY "Marketing creatives are publicly accessible"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'marketing-creatives');

CREATE POLICY "Users can upload marketing creatives for their company"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'marketing-creatives' 
    AND auth.uid() IS NOT NULL
  );

CREATE POLICY "Users can update their marketing creatives"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'marketing-creatives' 
    AND auth.uid() IS NOT NULL
  );

CREATE POLICY "Users can delete their marketing creatives"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'marketing-creatives' 
    AND auth.uid() IS NOT NULL
  );