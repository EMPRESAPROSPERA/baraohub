-- ============================================================================
-- RENOMEAÇÃO: species_catalog → mod_estoque_especies_catalogo
-- Padronização seguindo o padrão modular do sistema
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. RENOMEAR TABELA
-- ============================================================================

ALTER TABLE public.species_catalog RENAME TO mod_estoque_especies_catalogo;

-- ============================================================================
-- 2. RENOMEAR CONSTRAINTS E PRIMARY KEY
-- ============================================================================

ALTER TABLE public.mod_estoque_especies_catalogo 
  RENAME CONSTRAINT species_catalog_pkey TO mod_estoque_especies_catalogo_pkey;

-- Renomear constraint UNIQUE
ALTER TABLE public.mod_estoque_especies_catalogo 
  RENAME CONSTRAINT species_catalog_unique_per_company TO mod_estoque_especies_catalogo_unique_per_company;

-- ============================================================================
-- 3. RENOMEAR FOREIGN KEYS
-- ============================================================================

ALTER TABLE public.mod_estoque_especies_catalogo 
  DROP CONSTRAINT IF EXISTS species_catalog_hub_company_id_fkey;

ALTER TABLE public.mod_estoque_especies_catalogo 
  ADD CONSTRAINT mod_estoque_especies_catalogo_hub_company_id_fkey 
  FOREIGN KEY (hub_company_id) REFERENCES public.core_hub_companies(id) ON DELETE CASCADE;

-- ============================================================================
-- 4. RENOMEAR ÍNDICES
-- ============================================================================

ALTER INDEX IF EXISTS species_catalog_pkey 
  RENAME TO mod_estoque_especies_catalogo_pkey;

ALTER INDEX IF EXISTS idx_species_catalog_company 
  RENAME TO idx_mod_estoque_especies_catalogo_company;

ALTER INDEX IF EXISTS idx_species_catalog_global 
  RENAME TO idx_mod_estoque_especies_catalogo_global;

-- Criar índices adicionais para performance
CREATE INDEX IF NOT EXISTS idx_mod_estoque_especies_catalogo_popular_name 
  ON public.mod_estoque_especies_catalogo(popular_name);

CREATE INDEX IF NOT EXISTS idx_mod_estoque_especies_catalogo_scientific_name 
  ON public.mod_estoque_especies_catalogo(scientific_name);

-- ============================================================================
-- 5. RENOMEAR FUNÇÃO DO TRIGGER
-- ============================================================================

ALTER FUNCTION public.update_species_catalog_updated_at() 
  RENAME TO update_mod_estoque_especies_catalogo_updated_at;

-- ============================================================================
-- 6. RENOMEAR TRIGGER
-- ============================================================================

DROP TRIGGER IF EXISTS trg_species_catalog_updated_at 
  ON public.mod_estoque_especies_catalogo;

CREATE TRIGGER trg_mod_estoque_especies_catalogo_updated_at
  BEFORE UPDATE ON public.mod_estoque_especies_catalogo
  FOR EACH ROW
  EXECUTE FUNCTION public.update_mod_estoque_especies_catalogo_updated_at();

-- ============================================================================
-- 7. ATUALIZAR RLS POLICIES
-- ============================================================================

-- Remover policies antigas
DROP POLICY IF EXISTS "species_select_global_or_company" 
  ON public.mod_estoque_especies_catalogo;

DROP POLICY IF EXISTS "species_manage_own_company" 
  ON public.mod_estoque_especies_catalogo;

-- Criar policies com novo padrão
CREATE POLICY "mod_estoque_especies_catalogo_select_global_or_company"
  ON public.mod_estoque_especies_catalogo 
  FOR SELECT 
  USING (
    is_global = true 
    OR hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "mod_estoque_especies_catalogo_manage_own_company"
  ON public.mod_estoque_especies_catalogo 
  FOR ALL 
  USING (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  );

-- ============================================================================
-- 8. ATUALIZAR FOREIGN KEYS EM OUTRAS TABELAS
-- ============================================================================

-- Atualizar foreign key em mod_erp_stock_dof_lotes
ALTER TABLE public.mod_erp_stock_dof_lotes 
  DROP CONSTRAINT IF EXISTS mod_erp_stock_dof_lotes_species_id_fkey;

ALTER TABLE public.mod_erp_stock_dof_lotes 
  ADD CONSTRAINT mod_erp_stock_dof_lotes_species_id_fkey 
  FOREIGN KEY (species_id) REFERENCES public.mod_estoque_especies_catalogo(id);

-- ============================================================================
-- 9. ATUALIZAR VIEW v_products_by_species (se existir)
-- ============================================================================

DROP VIEW IF EXISTS public.v_products_by_species;

CREATE OR REPLACE VIEW public.v_products_by_species AS
SELECT 
  p.id AS product_id,
  p.name AS product_name,
  p.sku,
  p.description,
  p.unit_of_measure,
  p.price,
  p.processing_type,
  p.hub_company_id,
  p.company_id,
  p.is_active,
  p.wood_essence,
  sc.id AS species_id,
  sc.popular_name,
  sc.scientific_name
FROM public.mod_estoque_produto p
JOIN public.mod_estoque_especies_catalogo sc ON (
  lower(TRIM(BOTH FROM p.wood_essence)) = lower(TRIM(BOTH FROM sc.popular_name))
  AND p.hub_company_id = sc.hub_company_id
)
WHERE p.is_active = true
ORDER BY sc.popular_name, p.name;

COMMENT ON VIEW public.v_products_by_species IS 
  'View que relaciona produtos (mod_estoque_produto) com o catálogo de espécies';

-- ============================================================================
-- 10. ADICIONAR COMENTÁRIOS DE DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON TABLE public.mod_estoque_especies_catalogo IS 
  'Módulo Estoque > Espécies Catálogo - Catálogo normalizado de espécies de madeira com nomes popular e científico';

COMMENT ON COLUMN public.mod_estoque_especies_catalogo.popular_name IS 
  'Nome popular da espécie (ex: Cumaru, Cedrinho, Ipê)';

COMMENT ON COLUMN public.mod_estoque_especies_catalogo.scientific_name IS 
  'Nome científico da espécie (nomenclatura binomial)';

COMMENT ON COLUMN public.mod_estoque_especies_catalogo.is_global IS 
  'Espécies globais são visíveis para todas as empresas do sistema';

COMMENT ON COLUMN public.mod_estoque_especies_catalogo.hub_company_id IS 
  'ID da empresa (hub) proprietária da espécie no sistema multi-tenant';

COMMIT;


