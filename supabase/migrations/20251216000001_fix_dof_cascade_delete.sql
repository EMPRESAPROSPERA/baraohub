-- ============================================================================
-- CORRIGIR CONSTRAINTS PARA EXCLUSÃO EM CASCATA DE DOFs
-- ============================================================================
-- 
-- Problema identificado:
-- - mod_estoque_produto.dof_lote_id está com NO ACTION (impede exclusão)
-- - mod_estoque_produto_movimentacoes.dof_carga_id está com NO ACTION
--
-- Solução:
-- - Alterar para SET NULL para que ao excluir DOF, os campos sejam limpos
--   ao invés de impedir a exclusão
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. CORRIGIR CONSTRAINT DE mod_estoque_produto.dof_lote_id
-- ============================================================================

-- Remover constraint antiga
ALTER TABLE public.mod_estoque_produto
  DROP CONSTRAINT IF EXISTS mod_estoque_produto_dof_lote_id_fkey;

-- Recriar com SET NULL (limpa campos ao excluir DOF)
ALTER TABLE public.mod_estoque_produto
  ADD CONSTRAINT mod_estoque_produto_dof_lote_id_fkey
  FOREIGN KEY (dof_lote_id)
  REFERENCES public.mod_erp_stock_dof_lotes(id)
  ON DELETE SET NULL
  ON UPDATE NO ACTION;

-- ============================================================================
-- 2. CORRIGIR CONSTRAINT DE mod_estoque_produto_movimentacoes.dof_carga_id
-- ============================================================================

-- Verificar se a constraint existe e qual é o nome
DO $$
DECLARE
  constraint_name_var TEXT;
BEGIN
  -- Buscar nome da constraint
  SELECT tc.constraint_name INTO constraint_name_var
  FROM information_schema.table_constraints AS tc
  JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
  WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'mod_estoque_produto_movimentacoes'
    AND kcu.column_name = 'dof_carga_id'
  LIMIT 1;

  -- Se encontrou, remover e recriar
  IF constraint_name_var IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.mod_estoque_produto_movimentacoes DROP CONSTRAINT IF EXISTS %I', constraint_name_var);
    
    ALTER TABLE public.mod_estoque_produto_movimentacoes
      ADD CONSTRAINT mod_estoque_produto_movimentacoes_dof_carga_id_fkey
      FOREIGN KEY (dof_carga_id)
      REFERENCES public.mod_erp_stock_dof_cargas(id)
      ON DELETE SET NULL
      ON UPDATE NO ACTION;
  END IF;
END $$;

-- ============================================================================
-- 3. ADICIONAR COMENTÁRIOS DE DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON CONSTRAINT mod_estoque_produto_dof_lote_id_fkey ON public.mod_estoque_produto IS 
  'FK para mod_erp_stock_dof_lotes. Ao excluir DOF, os campos dof_lote_id, dof_number e dof_color_tag são limpos (SET NULL)';

COMMIT;

