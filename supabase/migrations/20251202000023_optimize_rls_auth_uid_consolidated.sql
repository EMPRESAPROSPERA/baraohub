-- ============================================================================
-- MIGRATION: Otimizar auth.uid() em Políticas RLS (CONSOLIDADA)
-- Data: 02/12/2025
-- Descrição: Otimiza auth.uid() usando (select auth.uid()) para cache
-- Performance: Reduz re-avaliação de usuário para cada linha
-- ============================================================================

BEGIN;

-- ============================================================================
-- PARTE 1: mod_erp_stock_dof_cargas
-- ============================================================================

DROP POLICY IF EXISTS "Users can manage mod_erp_stock_dof_cargas from their hub company" ON public.mod_erp_stock_dof_cargas;
DROP POLICY IF EXISTS "Admins can access all mod_erp_stock_dof_cargas" ON public.mod_erp_stock_dof_cargas;

CREATE POLICY "Users can manage mod_erp_stock_dof_cargas from their hub company" 
ON public.mod_erp_stock_dof_cargas 
FOR ALL 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

CREATE POLICY "Admins can access all mod_erp_stock_dof_cargas" 
ON public.mod_erp_stock_dof_cargas 
FOR ALL 
USING (public.is_admin_user());

-- ============================================================================
-- PARTE 2: mod_erp_stock_dof_saidas
-- ============================================================================

DROP POLICY IF EXISTS "Users can manage mod_erp_stock_dof_saidas from their hub company" ON public.mod_erp_stock_dof_saidas;
DROP POLICY IF EXISTS "Admins can access all mod_erp_stock_dof_saidas" ON public.mod_erp_stock_dof_saidas;

CREATE POLICY "Users can manage mod_erp_stock_dof_saidas from their hub company" 
ON public.mod_erp_stock_dof_saidas 
FOR ALL 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

CREATE POLICY "Admins can access all mod_erp_stock_dof_saidas" 
ON public.mod_erp_stock_dof_saidas 
FOR ALL 
USING (public.is_admin_user());

-- ============================================================================
-- PARTE 3: mod_erp_stock_dof_lotes
-- ============================================================================

DROP POLICY IF EXISTS "Users can view mod_erp_stock_dof_lotes from their hub company" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "Users can insert mod_erp_stock_dof_lotes" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "Users can update mod_erp_stock_dof_lotes" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "Users can delete mod_erp_stock_dof_lotes" ON public.mod_erp_stock_dof_lotes;

CREATE POLICY "Users can view mod_erp_stock_dof_lotes from their hub company" 
ON public.mod_erp_stock_dof_lotes 
FOR SELECT 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

CREATE POLICY "Users can insert mod_erp_stock_dof_lotes" 
ON public.mod_erp_stock_dof_lotes 
FOR INSERT 
WITH CHECK (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

CREATE POLICY "Users can update mod_erp_stock_dof_lotes" 
ON public.mod_erp_stock_dof_lotes 
FOR UPDATE 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

CREATE POLICY "Users can delete mod_erp_stock_dof_lotes" 
ON public.mod_erp_stock_dof_lotes 
FOR DELETE 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

-- ============================================================================
-- PARTE 4: mod_erp_stock_dof_files
-- ============================================================================

DROP POLICY IF EXISTS "Users can view mod_erp_stock_dof_files from their hub company" ON public.mod_erp_stock_dof_files;
DROP POLICY IF EXISTS "Users can insert mod_erp_stock_dof_files" ON public.mod_erp_stock_dof_files;

CREATE POLICY "Users can view mod_erp_stock_dof_files from their hub company" 
ON public.mod_erp_stock_dof_files 
FOR SELECT 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

CREATE POLICY "Users can insert mod_erp_stock_dof_files" 
ON public.mod_erp_stock_dof_files 
FOR INSERT 
WITH CHECK (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

-- ============================================================================
-- PARTE 5: mod_estoque_produto
-- ============================================================================

DROP POLICY IF EXISTS "Users can access mod_estoque_produto from their hub company" ON public.mod_estoque_produto;

CREATE POLICY "Users can access mod_estoque_produto from their hub company" 
ON public.mod_estoque_produto 
FOR ALL 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

-- ============================================================================
-- PARTE 6: mod_estoque_produto_movimentacoes
-- ============================================================================

DROP POLICY IF EXISTS "Users can manage mod_estoque_produto_movimentacoes from their hub company" ON public.mod_estoque_produto_movimentacoes;
DROP POLICY IF EXISTS "Admins can access all mod_estoque_produto_movimentacoes" ON public.mod_estoque_produto_movimentacoes;

CREATE POLICY "Users can manage mod_estoque_produto_movimentacoes from their hub company" 
ON public.mod_estoque_produto_movimentacoes 
FOR ALL 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

CREATE POLICY "Admins can access all mod_estoque_produto_movimentacoes" 
ON public.mod_estoque_produto_movimentacoes 
FOR ALL 
USING (public.is_admin_user());

-- ============================================================================
-- PARTE 7: mod_estoque_produto_comprimento
-- ============================================================================

DROP POLICY IF EXISTS "Users can manage mod_estoque_produto_comprimento from their hub company" ON public.mod_estoque_produto_comprimento;
DROP POLICY IF EXISTS "Admins can access all mod_estoque_produto_comprimento" ON public.mod_estoque_produto_comprimento;

CREATE POLICY "Users can manage mod_estoque_produto_comprimento from their hub company" 
ON public.mod_estoque_produto_comprimento 
FOR ALL 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

CREATE POLICY "Admins can access all mod_estoque_produto_comprimento" 
ON public.mod_estoque_produto_comprimento 
FOR ALL 
USING (public.is_admin_user());

-- ============================================================================
-- PARTE 8: mod_estoque_especies_catalogo
-- ============================================================================

DROP POLICY IF EXISTS "Users can view mod_estoque_especies_catalogo from their hub company" ON public.mod_estoque_especies_catalogo;
DROP POLICY IF EXISTS "Admins can access all mod_estoque_especies_catalogo" ON public.mod_estoque_especies_catalogo;

CREATE POLICY "Users can view mod_estoque_especies_catalogo from their hub company" 
ON public.mod_estoque_especies_catalogo 
FOR SELECT 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

CREATE POLICY "Admins can access all mod_estoque_especies_catalogo" 
ON public.mod_estoque_especies_catalogo 
FOR ALL 
USING (public.is_admin_user());

-- ============================================================================
-- PARTE 9: mod_estoque_produto_madeira
-- ============================================================================

DROP POLICY IF EXISTS "Users can view mod_estoque_produto_madeira from their hub company" ON public.mod_estoque_produto_madeira;
DROP POLICY IF EXISTS "Admins can access all mod_estoque_produto_madeira" ON public.mod_estoque_produto_madeira;

CREATE POLICY "Users can view mod_estoque_produto_madeira from their hub company" 
ON public.mod_estoque_produto_madeira 
FOR SELECT 
USING (
  hub_company_id IN (
    SELECT company_id 
    FROM public.core_user_companies 
    WHERE user_id = (select auth.uid())
  )
);

CREATE POLICY "Admins can access all mod_estoque_produto_madeira" 
ON public.mod_estoque_produto_madeira 
FOR ALL 
USING (public.is_admin_user());

-- ============================================================================
-- NOTA: mod_estoque_produto_categoria JÁ ESTÁ OTIMIZADA
-- Policies existentes já usam (select auth.uid()) - sem necessidade de modificação
-- ============================================================================

COMMIT;

