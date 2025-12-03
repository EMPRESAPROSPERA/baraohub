-- ============================================================================
-- MIGRATION: Consolidar Políticas RLS Duplicadas
-- Problema: Múltiplas policies para mesma operação degradam performance
-- Solução: Manter apenas uma policy por operação (SELECT/INSERT/UPDATE/DELETE)
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. mod_erp_stock_dof_lotes - Remover duplicatas
-- ============================================================================

-- Remover policies antigas/duplicadas
DROP POLICY IF EXISTS "Usuários podem ver lotes DOF da sua empresa" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "Usuários podem inserir lotes DOF" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "Usuários podem atualizar lotes DOF" ON public.mod_erp_stock_dof_lotes;

-- Manter apenas as policies com nome padronizado
-- (dof_lotes_select_by_company, dof_lotes_insert_by_company, etc.)

-- ============================================================================
-- 2. mod_erp_stock_dof_cargas - Consolidar em policy única
-- ============================================================================

-- Remover policies separadas de INSERT e UPDATE
DROP POLICY IF EXISTS "Users can insert mod_erp_stock_dof_cargas" ON public.mod_erp_stock_dof_cargas;
DROP POLICY IF EXISTS "Users can update mod_erp_stock_dof_cargas" ON public.mod_erp_stock_dof_cargas;
DROP POLICY IF EXISTS "Users can access mod_erp_stock_dof_cargas from their hub compan" ON public.mod_erp_stock_dof_cargas;

-- Manter apenas "Admins can access all mod_erp_stock_dof_cargas" (ALL)
-- E criar policies específicas otimizadas

CREATE POLICY "Users manage mod_erp_stock_dof_cargas"
  ON public.mod_erp_stock_dof_cargas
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
-- 3. mod_erp_stock_dof_saidas - Consolidar em policy única
-- ============================================================================

-- Remover policy separada de INSERT
DROP POLICY IF EXISTS "Users can insert mod_erp_stock_dof_saidas" ON public.mod_erp_stock_dof_saidas;
DROP POLICY IF EXISTS "Users can access mod_erp_stock_dof_saidas from their hub compan" ON public.mod_erp_stock_dof_saidas;

-- Manter apenas "Admins can access all mod_erp_stock_dof_saidas" (ALL)
-- E criar policy única para usuários

CREATE POLICY "Users manage mod_erp_stock_dof_saidas"
  ON public.mod_erp_stock_dof_saidas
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
-- 4. mod_estoque_produto_comprimento - Já tem policy ALL (OK)
-- ============================================================================
-- Tabela já usa "Users can access mod_estoque_produto_comprimento from their hub" (ALL)
-- Nada a fazer aqui

-- ============================================================================
-- 5. mod_estoque_produto_movimentacoes - Já tem policies ALL (OK)
-- ============================================================================
-- Tabela já usa policies ALL consolidadas
-- Nada a fazer aqui

COMMIT;

-- ============================================================================
-- RESULTADO: Redução de ~8 policies duplicadas para 2 policies consolidadas
-- Performance: Menos policies = menos overhead no RLS
-- ============================================================================


