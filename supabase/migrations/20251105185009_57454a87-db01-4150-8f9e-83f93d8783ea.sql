-- Passo 1: Dropar view temporariamente
DROP VIEW IF EXISTS public.quote_items;

-- Passo 2: Adicionar coluna description na tabela base
ALTER TABLE public.mod_comercial_orcamentos_itens 
ADD COLUMN IF NOT EXISTS description TEXT NULL;

COMMENT ON COLUMN public.mod_comercial_orcamentos_itens.description 
IS 'Descrição detalhada: acabamento, portas/gavetas, acessórios, specs técnicas';

-- Passo 3: Recriar a view com todas as colunas incluindo description
CREATE VIEW public.quote_items AS
SELECT 
  id,
  quote_id,
  product_name,
  product_code,
  quantity,
  unit_price,
  total_price,
  description,
  calc_snapshot,
  created_at,
  updated_at
FROM public.mod_comercial_orcamentos_itens;