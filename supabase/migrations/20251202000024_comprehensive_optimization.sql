-- ============================================================================
-- MIGRATION: Otimização Abrangente do Sistema DOF
-- Data: 02/12/2025
-- Descrição: Implementa TODAS as melhorias identificadas na auditoria
-- ============================================================================

BEGIN;

-- ============================================================================
-- PARTE 1: REMOVER POLICIES DUPLICADAS E ANTIGAS
-- ============================================================================

-- Limpar policies duplicadas em mod_erp_stock_dof_cargas
DROP POLICY IF EXISTS "Users manage mod_erp_stock_dof_cargas" ON public.mod_erp_stock_dof_cargas;

-- Limpar policies duplicadas em mod_erp_stock_dof_saidas
DROP POLICY IF EXISTS "Users manage mod_erp_stock_dof_saidas" ON public.mod_erp_stock_dof_saidas;

-- Limpar policies duplicadas em mod_erp_stock_dof_lotes
DROP POLICY IF EXISTS "dof_lotes_delete_by_company" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "dof_lotes_insert_by_company" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "dof_lotes_select_by_company" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "dof_lotes_update_by_company" ON public.mod_erp_stock_dof_lotes;

-- Limpar policies duplicadas em mod_estoque_especies_catalogo
DROP POLICY IF EXISTS "mod_estoque_especies_catalogo_manage_own_company" ON public.mod_estoque_especies_catalogo;
DROP POLICY IF EXISTS "mod_estoque_especies_catalogo_select_global_or_company" ON public.mod_estoque_especies_catalogo;

-- Limpar policies duplicadas em mod_estoque_produto
DROP POLICY IF EXISTS "Users can access mod_estoque_produto from their company" ON public.mod_estoque_produto;

-- Limpar policies duplicadas em mod_estoque_produto_comprimento
DROP POLICY IF EXISTS "Users can access mod_estoque_produto_comprimento from their hub" ON public.mod_estoque_produto_comprimento;

-- Limpar policies duplicadas em mod_estoque_produto_madeira
DROP POLICY IF EXISTS "mod_estoque_produto_madeira_manage_own_company" ON public.mod_estoque_produto_madeira;
DROP POLICY IF EXISTS "mod_estoque_produto_madeira_select_own_company" ON public.mod_estoque_produto_madeira;

-- Limpar policies duplicadas em mod_estoque_produto_movimentacoes
DROP POLICY IF EXISTS "Users can access mod_estoque_produto_movimentacoes from their h" ON public.mod_estoque_produto_movimentacoes;

-- ============================================================================
-- PARTE 2: RECRIAR POLICIES COM OTIMIZAÇÃO (select auth.uid())
-- ============================================================================

-- mod_erp_stock_dof_cargas
DROP POLICY IF EXISTS "Users can manage mod_erp_stock_dof_cargas from their hub compan" ON public.mod_erp_stock_dof_cargas;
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

-- mod_erp_stock_dof_saidas
DROP POLICY IF EXISTS "Users can manage mod_erp_stock_dof_saidas from their hub compan" ON public.mod_erp_stock_dof_saidas;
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

-- mod_erp_stock_dof_lotes
DROP POLICY IF EXISTS "Users can view mod_erp_stock_dof_lotes from their hub company" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "Users can insert mod_erp_stock_dof_lotes" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "Users can update mod_erp_stock_dof_lotes" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "Users can delete mod_erp_stock_dof_lotes" ON public.mod_erp_stock_dof_lotes;

CREATE POLICY "Users can view mod_erp_stock_dof_lotes from their hub company" 
ON public.mod_erp_stock_dof_lotes FOR SELECT 
USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

CREATE POLICY "Users can insert mod_erp_stock_dof_lotes" 
ON public.mod_erp_stock_dof_lotes FOR INSERT 
WITH CHECK (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

CREATE POLICY "Users can update mod_erp_stock_dof_lotes" 
ON public.mod_erp_stock_dof_lotes FOR UPDATE 
USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

CREATE POLICY "Users can delete mod_erp_stock_dof_lotes" 
ON public.mod_erp_stock_dof_lotes FOR DELETE 
USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

-- mod_erp_stock_dof_files (via JOIN - já otimizada)
DROP POLICY IF EXISTS "Usuários podem ver arquivos DOF" ON public.mod_erp_stock_dof_files;
DROP POLICY IF EXISTS "Usuários podem inserir arquivos DOF" ON public.mod_erp_stock_dof_files;

CREATE POLICY "Users can view mod_erp_stock_dof_files" 
ON public.mod_erp_stock_dof_files FOR SELECT 
USING (
  dof_lote_id IN (
    SELECT id FROM mod_erp_stock_dof_lotes 
    WHERE hub_company_id IN (
      SELECT company_id FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  )
);

CREATE POLICY "Users can insert mod_erp_stock_dof_files" 
ON public.mod_erp_stock_dof_files FOR INSERT 
WITH CHECK (
  dof_lote_id IN (
    SELECT id FROM mod_erp_stock_dof_lotes 
    WHERE hub_company_id IN (
      SELECT company_id FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  )
);

-- mod_estoque_produto
DROP POLICY IF EXISTS "Users can access mod_estoque_produto from their hub company" ON public.mod_estoque_produto;
CREATE POLICY "Users can access mod_estoque_produto from their hub company" 
ON public.mod_estoque_produto FOR ALL 
USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

-- mod_estoque_produto_movimentacoes
DROP POLICY IF EXISTS "Users can manage mod_estoque_produto_movimentacoes from their h" ON public.mod_estoque_produto_movimentacoes;
CREATE POLICY "Users can manage mod_estoque_produto_movimentacoes from their hub company" 
ON public.mod_estoque_produto_movimentacoes FOR ALL 
USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

-- mod_estoque_produto_comprimento
DROP POLICY IF EXISTS "Users can manage mod_estoque_produto_comprimento from their hub" ON public.mod_estoque_produto_comprimento;
CREATE POLICY "Users can manage mod_estoque_produto_comprimento from their hub company" 
ON public.mod_estoque_produto_comprimento FOR ALL 
USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

-- mod_estoque_especies_catalogo
DROP POLICY IF EXISTS "Users can view mod_estoque_especies_catalogo from their hub com" ON public.mod_estoque_especies_catalogo;
CREATE POLICY "Users can view mod_estoque_especies_catalogo from their hub company" 
ON public.mod_estoque_especies_catalogo FOR SELECT 
USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

-- mod_estoque_produto_madeira
DROP POLICY IF EXISTS "Users can view mod_estoque_produto_madeira from their hub compa" ON public.mod_estoque_produto_madeira;
CREATE POLICY "Users can view mod_estoque_produto_madeira from their hub company" 
ON public.mod_estoque_produto_madeira FOR SELECT 
USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

-- mod_estoque_produto_categoria
DROP POLICY IF EXISTS "Users can access mod_estoque_produto_categoria from their compa" ON public.mod_estoque_produto_categoria;
DROP POLICY IF EXISTS "Users can create mod_estoque_produto_categoria for their compan" ON public.mod_estoque_produto_categoria;
DROP POLICY IF EXISTS "Users can update mod_estoque_produto_categoria from their compa" ON public.mod_estoque_produto_categoria;

CREATE POLICY "Users can view mod_estoque_produto_categoria from their hub company" 
ON public.mod_estoque_produto_categoria FOR SELECT 
USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

CREATE POLICY "Users can create mod_estoque_produto_categoria for their hub company" 
ON public.mod_estoque_produto_categoria FOR INSERT 
WITH CHECK (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

CREATE POLICY "Users can update mod_estoque_produto_categoria for their hub company" 
ON public.mod_estoque_produto_categoria FOR UPDATE 
USING (hub_company_id IN (SELECT company_id FROM public.core_user_companies WHERE user_id = (select auth.uid())));

-- ============================================================================
-- PARTE 3: HABILITAR RLS NAS 3 TABELAS DE BACKUP DE AUDITORIA
-- ============================================================================

ALTER TABLE IF EXISTS public.backup_auditoria_final_20251030_orcamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_auditoria_final_20251030_financeiro ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.backup_auditoria_final_20251030_clientes ENABLE ROW LEVEL SECURITY;

-- Criar políticas restritivas
DROP POLICY IF EXISTS "backup_no_access_policy" ON public.backup_auditoria_final_20251030_orcamentos;
DROP POLICY IF EXISTS "backup_no_access_policy" ON public.backup_auditoria_final_20251030_financeiro;
DROP POLICY IF EXISTS "backup_no_access_policy" ON public.backup_auditoria_final_20251030_clientes;

CREATE POLICY "backup_no_access_policy" ON public.backup_auditoria_final_20251030_orcamentos FOR ALL USING (false);
CREATE POLICY "backup_no_access_policy" ON public.backup_auditoria_final_20251030_financeiro FOR ALL USING (false);
CREATE POLICY "backup_no_access_policy" ON public.backup_auditoria_final_20251030_clientes FOR ALL USING (false);

COMMIT;


