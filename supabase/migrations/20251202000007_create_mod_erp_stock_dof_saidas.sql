-- ============================================================================
-- CRIAR TABELA mod_erp_stock_dof_saidas
-- Registra cada saída de produto vinculada a uma carga DOF específica
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. CRIAR TABELA
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.mod_erp_stock_dof_saidas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dof_carga_id UUID NOT NULL REFERENCES public.mod_erp_stock_dof_cargas(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.mod_estoque_produto(id) ON DELETE RESTRICT,
  movement_id UUID REFERENCES public.mod_estoque_produto_movimentacoes(id),
  quantity NUMERIC NOT NULL CHECK (quantity > 0),
  volume_m3 NUMERIC NOT NULL CHECK (volume_m3 >= 0),
  exit_type TEXT NOT NULL CHECK (exit_type IN ('venda', 'transferencia', 'ajuste', 'perda', 'producao')),
  is_manual_allocation BOOLEAN DEFAULT false NOT NULL,
  notes TEXT,
  exit_date DATE NOT NULL,
  hub_company_id UUID NOT NULL REFERENCES public.core_hub_companies(id),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  created_by UUID REFERENCES auth.users(id)
);

-- ============================================================================
-- 2. CRIAR ÍNDICES PARA PERFORMANCE
-- ============================================================================

CREATE INDEX idx_dof_saidas_carga 
  ON public.mod_erp_stock_dof_saidas(dof_carga_id);

CREATE INDEX idx_dof_saidas_product 
  ON public.mod_erp_stock_dof_saidas(product_id);

CREATE INDEX idx_dof_saidas_movement 
  ON public.mod_erp_stock_dof_saidas(movement_id) 
  WHERE movement_id IS NOT NULL;

CREATE INDEX idx_dof_saidas_company 
  ON public.mod_erp_stock_dof_saidas(hub_company_id);

CREATE INDEX idx_dof_saidas_company_date 
  ON public.mod_erp_stock_dof_saidas(hub_company_id, exit_date DESC);

CREATE INDEX idx_dof_saidas_exit_type 
  ON public.mod_erp_stock_dof_saidas(exit_type);

CREATE INDEX idx_dof_saidas_exit_date 
  ON public.mod_erp_stock_dof_saidas(exit_date DESC);

-- Índice para consultas de rastreabilidade
CREATE INDEX idx_dof_saidas_carga_date 
  ON public.mod_erp_stock_dof_saidas(dof_carga_id, exit_date DESC);

-- ============================================================================
-- 3. HABILITAR ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE public.mod_erp_stock_dof_saidas ENABLE ROW LEVEL SECURITY;

-- Policy: Usuários podem ver saídas DOF da sua empresa
CREATE POLICY "Users can access mod_erp_stock_dof_saidas from their hub company"
  ON public.mod_erp_stock_dof_saidas
  FOR SELECT
  USING (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  );

-- Policy: Usuários podem inserir saídas DOF
CREATE POLICY "Users can insert mod_erp_stock_dof_saidas"
  ON public.mod_erp_stock_dof_saidas
  FOR INSERT
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  );

-- Policy: Admins podem ver/gerenciar tudo
CREATE POLICY "Admins can access all mod_erp_stock_dof_saidas"
  ON public.mod_erp_stock_dof_saidas
  FOR ALL
  USING (public.is_admin_user());

-- ============================================================================
-- 4. ADICIONAR COMENTÁRIOS DE DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON TABLE public.mod_erp_stock_dof_saidas IS 
  'Módulo ERP Stock > DOF Saídas - Registra cada saída de produto vinculada a uma carga DOF específica. 
   Permite rastreabilidade completa e controle de origem do produto.';

COMMENT ON COLUMN public.mod_erp_stock_dof_saidas.dof_carga_id IS 
  'Referência à carga DOF de origem desta saída';

COMMENT ON COLUMN public.mod_erp_stock_dof_saidas.product_id IS 
  'Referência ao produto no catálogo';

COMMENT ON COLUMN public.mod_erp_stock_dof_saidas.movement_id IS 
  'Referência opcional à movimentação de estoque correspondente';

COMMENT ON COLUMN public.mod_erp_stock_dof_saidas.quantity IS 
  'Quantidade de peças que saíram';

COMMENT ON COLUMN public.mod_erp_stock_dof_saidas.volume_m3 IS 
  'Volume em metros cúbicos que saiu';

COMMENT ON COLUMN public.mod_erp_stock_dof_saidas.exit_type IS 
  'Tipo de saída: venda, transferencia, ajuste, perda ou producao';

COMMENT ON COLUMN public.mod_erp_stock_dof_saidas.is_manual_allocation IS 
  'Indica se a alocação foi feita manualmente (true) ou automaticamente via FIFO (false)';

COMMENT ON COLUMN public.mod_erp_stock_dof_saidas.notes IS 
  'Observações sobre a saída';

COMMENT ON COLUMN public.mod_erp_stock_dof_saidas.exit_date IS 
  'Data da saída';

COMMENT ON COLUMN public.mod_erp_stock_dof_saidas.hub_company_id IS 
  'ID da empresa (hub) no sistema multi-tenant';

COMMIT;


