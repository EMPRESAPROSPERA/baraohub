-- ============================================================================
-- ADICIONAR dof_carga_id EM mod_estoque_produto_movimentacoes
-- Vincular movimentações às cargas DOF para rastreabilidade completa
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. ADICIONAR COLUNA dof_carga_id
-- ============================================================================

ALTER TABLE public.mod_estoque_produto_movimentacoes
  ADD COLUMN IF NOT EXISTS dof_carga_id UUID;

-- ============================================================================
-- 2. ADICIONAR FOREIGN KEY
-- ============================================================================

ALTER TABLE public.mod_estoque_produto_movimentacoes 
  DROP CONSTRAINT IF EXISTS mod_estoque_produto_movimentacoes_dof_carga_id_fkey;

ALTER TABLE public.mod_estoque_produto_movimentacoes 
  ADD CONSTRAINT mod_estoque_produto_movimentacoes_dof_carga_id_fkey 
  FOREIGN KEY (dof_carga_id) REFERENCES public.mod_erp_stock_dof_cargas(id);

-- ============================================================================
-- 3. CRIAR ÍNDICE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_movimentacoes_dof_carga 
  ON public.mod_estoque_produto_movimentacoes(dof_carga_id) 
  WHERE dof_carga_id IS NOT NULL;

-- Índice composto para consultas de movimentações por carga e data
CREATE INDEX IF NOT EXISTS idx_movimentacoes_dof_carga_date 
  ON public.mod_estoque_produto_movimentacoes(dof_carga_id, created_at DESC) 
  WHERE dof_carga_id IS NOT NULL;

-- ============================================================================
-- 4. ADICIONAR COMENTÁRIO DE DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON COLUMN public.mod_estoque_produto_movimentacoes.dof_carga_id IS 
  'Referência opcional à carga DOF relacionada a esta movimentação. 
   Permite rastreabilidade completa: saber de qual DOF originou cada movimentação de estoque.';

COMMIT;


