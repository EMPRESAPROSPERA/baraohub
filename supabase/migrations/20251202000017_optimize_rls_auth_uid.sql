-- ============================================================================
-- MIGRATION: Otimizar auth.uid() nas Políticas RLS do Sistema DOF
-- Problema: auth.uid() sem (select ...) é re-avaliado para cada linha
-- Solução: Usar (select auth.uid()) para calcular uma vez por query
-- Referência: https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. mod_erp_stock_dof_lotes
-- ============================================================================

-- Recriar dof_lotes_select_by_company
DROP POLICY IF EXISTS "dof_lotes_select_by_company" ON public.mod_erp_stock_dof_lotes;
CREATE POLICY "dof_lotes_select_by_company"
  ON public.mod_erp_stock_dof_lotes
  FOR SELECT
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- Recriar dof_lotes_insert_by_company
DROP POLICY IF EXISTS "dof_lotes_insert_by_company" ON public.mod_erp_stock_dof_lotes;
CREATE POLICY "dof_lotes_insert_by_company"
  ON public.mod_erp_stock_dof_lotes
  FOR INSERT
  TO authenticated, dashboard_user
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- Recriar dof_lotes_update_by_company
DROP POLICY IF EXISTS "dof_lotes_update_by_company" ON public.mod_erp_stock_dof_lotes;
CREATE POLICY "dof_lotes_update_by_company"
  ON public.mod_erp_stock_dof_lotes
  FOR UPDATE
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- Recriar dof_lotes_delete_by_company
DROP POLICY IF EXISTS "dof_lotes_delete_by_company" ON public.mod_erp_stock_dof_lotes;
CREATE POLICY "dof_lotes_delete_by_company"
  ON public.mod_erp_stock_dof_lotes
  FOR DELETE
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 2. mod_erp_stock_dof_files
-- ============================================================================

-- Recriar "Usuários podem ver arquivos DOF"
DROP POLICY IF EXISTS "Usuários podem ver arquivos DOF" ON public.mod_erp_stock_dof_files;
CREATE POLICY "Usuários podem ver arquivos DOF"
  ON public.mod_erp_stock_dof_files
  FOR SELECT
  TO authenticated, dashboard_user
  USING (
    dof_lote_id IN (
      SELECT id 
      FROM public.mod_erp_stock_dof_lotes 
      WHERE hub_company_id IN (
        SELECT company_id 
        FROM public.core_user_companies 
        WHERE user_id = (select auth.uid())
      )
    )
  );

-- Recriar "Usuários podem inserir arquivos DOF"
DROP POLICY IF EXISTS "Usuários podem inserir arquivos DOF" ON public.mod_erp_stock_dof_files;
CREATE POLICY "Usuários podem inserir arquivos DOF"
  ON public.mod_erp_stock_dof_files
  FOR INSERT
  TO authenticated, dashboard_user
  WITH CHECK (
    dof_lote_id IN (
      SELECT id 
      FROM public.mod_erp_stock_dof_lotes 
      WHERE hub_company_id IN (
        SELECT company_id 
        FROM public.core_user_companies 
        WHERE user_id = (select auth.uid())
      )
    )
  );

-- ============================================================================
-- 3. mod_estoque_produto
-- ============================================================================

-- Recriar "Users can access mod_estoque_produto from their company"
DROP POLICY IF EXISTS "Users can access mod_estoque_produto from their company" ON public.mod_estoque_produto;
CREATE POLICY "Users can access mod_estoque_produto from their company"
  ON public.mod_estoque_produto
  FOR ALL
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 4. mod_estoque_produto_comprimento
-- ============================================================================

-- Recriar "Users can access mod_estoque_produto_comprimento from their hub"
DROP POLICY IF EXISTS "Users can access mod_estoque_produto_comprimento from their hub" ON public.mod_estoque_produto_comprimento;
CREATE POLICY "Users can access mod_estoque_produto_comprimento from their hub"
  ON public.mod_estoque_produto_comprimento
  FOR ALL
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 5. mod_estoque_produto_movimentacoes
-- ============================================================================

-- Recriar "Users can access mod_estoque_produto_movimentacoes from their h"
DROP POLICY IF EXISTS "Users can access mod_estoque_produto_movimentacoes from their h" ON public.mod_estoque_produto_movimentacoes;
CREATE POLICY "Users can access mod_estoque_produto_movimentacoes from their h"
  ON public.mod_estoque_produto_movimentacoes
  FOR ALL
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 6. mod_estoque_especies_catalogo
-- ============================================================================

-- Recriar mod_estoque_especies_catalogo_select_global_or_company
DROP POLICY IF EXISTS "mod_estoque_especies_catalogo_select_global_or_company" ON public.mod_estoque_especies_catalogo;
CREATE POLICY "mod_estoque_especies_catalogo_select_global_or_company"
  ON public.mod_estoque_especies_catalogo
  FOR SELECT
  TO authenticated, dashboard_user
  USING (
    is_global = true 
    OR hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- Recriar mod_estoque_especies_catalogo_manage_own_company
DROP POLICY IF EXISTS "mod_estoque_especies_catalogo_manage_own_company" ON public.mod_estoque_especies_catalogo;
CREATE POLICY "mod_estoque_especies_catalogo_manage_own_company"
  ON public.mod_estoque_especies_catalogo
  FOR ALL
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 7. mod_estoque_produto_madeira
-- ============================================================================

-- Recriar mod_estoque_produto_madeira_select_own_company
DROP POLICY IF EXISTS "mod_estoque_produto_madeira_select_own_company" ON public.mod_estoque_produto_madeira;
CREATE POLICY "mod_estoque_produto_madeira_select_own_company"
  ON public.mod_estoque_produto_madeira
  FOR SELECT
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- Recriar mod_estoque_produto_madeira_manage_own_company
DROP POLICY IF EXISTS "mod_estoque_produto_madeira_manage_own_company" ON public.mod_estoque_produto_madeira;
CREATE POLICY "mod_estoque_produto_madeira_manage_own_company"
  ON public.mod_estoque_produto_madeira
  FOR ALL
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 8. mod_estoque_produto_categoria
-- ============================================================================

-- Recriar "Users can access mod_estoque_produto_categoria from their compa"
DROP POLICY IF EXISTS "Users can access mod_estoque_produto_categoria from their compa" ON public.mod_estoque_produto_categoria;
CREATE POLICY "Users can access mod_estoque_produto_categoria from their compa"
  ON public.mod_estoque_produto_categoria
  FOR SELECT
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- Recriar "Users can create mod_estoque_produto_categoria for their compan"
DROP POLICY IF EXISTS "Users can create mod_estoque_produto_categoria for their compan" ON public.mod_estoque_produto_categoria;
CREATE POLICY "Users can create mod_estoque_produto_categoria for their compan"
  ON public.mod_estoque_produto_categoria
  FOR INSERT
  TO authenticated, dashboard_user
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- Recriar "Users can update mod_estoque_produto_categoria from their compa"
DROP POLICY IF EXISTS "Users can update mod_estoque_produto_categoria from their compa" ON public.mod_estoque_produto_categoria;
CREATE POLICY "Users can update mod_estoque_produto_categoria from their compa"
  ON public.mod_estoque_produto_categoria
  FOR UPDATE
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

COMMIT;

-- ============================================================================
-- RESULTADO:
-- - Removidas ~6 policies duplicadas
-- - Consolidadas em 2 policies únicas (cargas + saidas)
-- - Todas com (select auth.uid()) otimizado
-- ============================================================================


