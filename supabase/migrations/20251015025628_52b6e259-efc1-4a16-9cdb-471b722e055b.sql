-- Adicionar colunas para produtos de móveis na tabela products
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS furniture_type TEXT,
ADD COLUMN IF NOT EXISTS dimensions TEXT,
ADD COLUMN IF NOT EXISTS finish TEXT,
ADD COLUMN IF NOT EXISTS doors INTEGER,
ADD COLUMN IF NOT EXISTS accessories TEXT;

-- Adicionar comentários para documentação
COMMENT ON COLUMN public.products.furniture_type IS 'Tipo de móvel (ex: Guarda-roupa, Cozinha Planejada)';
COMMENT ON COLUMN public.products.dimensions IS 'Dimensões do móvel (ex: 2.50m x 2.20m x 0.60m)';
COMMENT ON COLUMN public.products.finish IS 'Acabamento do móvel (ex: MDF Branco, Madeira Natural)';
COMMENT ON COLUMN public.products.doors IS 'Número de portas/gavetas';
COMMENT ON COLUMN public.products.accessories IS 'Acessórios do móvel (ex: Puxadores cromados, LED interno)';