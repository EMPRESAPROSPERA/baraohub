-- ============================================================================
-- RENOMEAÇÃO DA TABELA product_categories PARA mod_estoque_produto_categoria
-- Padronização do nome da tabela seguindo o padrão do módulo de estoque
-- ============================================================================

-- 1. Renomear a tabela
ALTER TABLE public.product_categories RENAME TO mod_estoque_produto_categoria;

-- 2. Renomear constraints
ALTER TABLE public.mod_estoque_produto_categoria
  RENAME CONSTRAINT product_categories_pkey TO mod_estoque_produto_categoria_pkey;

ALTER TABLE public.mod_estoque_produto_categoria
  RENAME CONSTRAINT product_categories_company_id_name_key TO mod_estoque_produto_categoria_company_id_name_key;

ALTER TABLE public.mod_estoque_produto_categoria
  RENAME CONSTRAINT product_categories_hub_company_id_fkey TO mod_estoque_produto_categoria_hub_company_id_fkey;

-- 3. Renomear índices
ALTER INDEX IF EXISTS product_categories_pkey RENAME TO mod_estoque_produto_categoria_pkey;
ALTER INDEX IF EXISTS product_categories_company_id_name_key RENAME TO mod_estoque_produto_categoria_company_id_name_key;
ALTER INDEX IF EXISTS idx_product_categories_hub_company_id RENAME TO idx_mod_estoque_produto_categoria_hub_company_id;

-- 4. Renomear trigger
ALTER TRIGGER update_product_categories_updated_at ON public.mod_estoque_produto_categoria
  RENAME TO update_mod_estoque_produto_categoria_updated_at;

-- 5. Renomear políticas RLS
ALTER POLICY "Admins can view all product categories" ON public.mod_estoque_produto_categoria
  RENAME TO "Admins can view all mod_estoque_produto_categoria";

ALTER POLICY "Users can access categories from their company" ON public.mod_estoque_produto_categoria
  RENAME TO "Users can access mod_estoque_produto_categoria from their company";

ALTER POLICY "Users can create product categories for their company" ON public.mod_estoque_produto_categoria
  RENAME TO "Users can create mod_estoque_produto_categoria for their company";

ALTER POLICY "Users can update product categories from their company" ON public.mod_estoque_produto_categoria
  RENAME TO "Users can update mod_estoque_produto_categoria from their company";

-- 6. Atualizar comentários
COMMENT ON TABLE public.mod_estoque_produto_categoria IS 'Módulo Estoque > Produto Categoria - Categorias de produtos';
COMMENT ON COLUMN public.mod_estoque_produto_categoria.name IS 'Nome da categoria de produto';
COMMENT ON COLUMN public.mod_estoque_produto_categoria.hub_company_id IS 'ID da empresa (hub) associada à categoria';

