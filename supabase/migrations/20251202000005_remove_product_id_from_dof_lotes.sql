-- ============================================================================
-- REMOVER product_id DE mod_erp_stock_dof_lotes
-- A relação correta é N produtos para 1 DOF através da tabela de cargas
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. REMOVER FOREIGN KEY CONSTRAINT
-- ============================================================================

ALTER TABLE public.mod_erp_stock_dof_lotes 
  DROP CONSTRAINT IF EXISTS mod_erp_stock_dof_lotes_product_id_fkey;

ALTER TABLE public.mod_erp_stock_dof_lotes 
  DROP CONSTRAINT IF EXISTS fk_dof_lotes_product;

-- ============================================================================
-- 2. REMOVER ÍNDICE
-- ============================================================================

DROP INDEX IF EXISTS public.idx_dof_lotes_product;
DROP INDEX IF EXISTS public.idx_dof_lotes_product_id;
DROP INDEX IF EXISTS public.idx_products_dof;

-- ============================================================================
-- 3. REMOVER COLUNA product_id
-- ============================================================================

ALTER TABLE public.mod_erp_stock_dof_lotes 
  DROP COLUMN IF EXISTS product_id;

-- ============================================================================
-- 4. ADICIONAR COMENTÁRIO DE DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON TABLE public.mod_erp_stock_dof_lotes IS 
  'Módulo ERP Stock > DOF Lotes - Cadastro de lotes DOF (Documento de Origem Florestal). 
   Relação com produtos é feita através da tabela mod_erp_stock_dof_cargas (N:M)';

COMMIT;


