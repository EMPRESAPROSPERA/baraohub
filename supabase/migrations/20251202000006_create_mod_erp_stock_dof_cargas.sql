-- ============================================================================
-- CRIAR TABELA mod_erp_stock_dof_cargas
-- Registra cada entrada de produto vinda de um DOF específico
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. CRIAR TABELA
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.mod_erp_stock_dof_cargas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dof_lote_id UUID NOT NULL REFERENCES public.mod_erp_stock_dof_lotes(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.mod_estoque_produto(id) ON DELETE RESTRICT,
  quantity NUMERIC NOT NULL CHECK (quantity > 0),
  volume_m3 NUMERIC NOT NULL CHECK (volume_m3 > 0),
  unit_price NUMERIC,
  total_price NUMERIC,
  remaining_quantity NUMERIC NOT NULL CHECK (remaining_quantity >= 0 AND remaining_quantity <= quantity),
  entry_date DATE NOT NULL,
  hub_company_id UUID NOT NULL REFERENCES public.core_hub_companies(id),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(dof_lote_id, product_id, entry_date)
);

-- ============================================================================
-- 2. CRIAR ÍNDICES PARA PERFORMANCE
-- ============================================================================

CREATE INDEX idx_dof_cargas_dof_lote 
  ON public.mod_erp_stock_dof_cargas(dof_lote_id);

CREATE INDEX idx_dof_cargas_product 
  ON public.mod_erp_stock_dof_cargas(product_id);

-- Índice filtrado para consultas de cargas disponíveis (FIFO)
CREATE INDEX idx_dof_cargas_remaining 
  ON public.mod_erp_stock_dof_cargas(product_id, entry_date, remaining_quantity)
  WHERE remaining_quantity > 0;

CREATE INDEX idx_dof_cargas_company 
  ON public.mod_erp_stock_dof_cargas(hub_company_id);

CREATE INDEX idx_dof_cargas_entry_date 
  ON public.mod_erp_stock_dof_cargas(entry_date DESC);

-- Índice composto para consultas por DOF e produto
CREATE INDEX idx_dof_cargas_dof_product 
  ON public.mod_erp_stock_dof_cargas(dof_lote_id, product_id);

-- ============================================================================
-- 3. CRIAR TRIGGER DE updated_at
-- ============================================================================

CREATE TRIGGER update_mod_erp_stock_dof_cargas_updated_at
  BEFORE UPDATE ON public.mod_erp_stock_dof_cargas
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 4. HABILITAR ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE public.mod_erp_stock_dof_cargas ENABLE ROW LEVEL SECURITY;

-- Policy: Usuários podem ver cargas DOF da sua empresa
CREATE POLICY "Users can access mod_erp_stock_dof_cargas from their hub company"
  ON public.mod_erp_stock_dof_cargas
  FOR SELECT
  USING (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  );

-- Policy: Usuários podem inserir cargas DOF
CREATE POLICY "Users can insert mod_erp_stock_dof_cargas"
  ON public.mod_erp_stock_dof_cargas
  FOR INSERT
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  );

-- Policy: Usuários podem atualizar cargas DOF (principalmente remaining_quantity)
CREATE POLICY "Users can update mod_erp_stock_dof_cargas"
  ON public.mod_erp_stock_dof_cargas
  FOR UPDATE
  USING (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  );

-- Policy: Admins podem ver/gerenciar tudo
CREATE POLICY "Admins can access all mod_erp_stock_dof_cargas"
  ON public.mod_erp_stock_dof_cargas
  FOR ALL
  USING (public.is_admin_user());

-- ============================================================================
-- 5. ADICIONAR COMENTÁRIOS DE DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON TABLE public.mod_erp_stock_dof_cargas IS 
  'Módulo ERP Stock > DOF Cargas - Registra cada entrada de produto vinda de um DOF específico. 
   Permite rastreabilidade completa e controle FIFO de estoque.';

COMMENT ON COLUMN public.mod_erp_stock_dof_cargas.dof_lote_id IS 
  'Referência ao lote DOF de origem';

COMMENT ON COLUMN public.mod_erp_stock_dof_cargas.product_id IS 
  'Referência ao produto no catálogo';

COMMENT ON COLUMN public.mod_erp_stock_dof_cargas.quantity IS 
  'Quantidade total de peças que entraram nesta carga';

COMMENT ON COLUMN public.mod_erp_stock_dof_cargas.volume_m3 IS 
  'Volume total em metros cúbicos desta carga';

COMMENT ON COLUMN public.mod_erp_stock_dof_cargas.unit_price IS 
  'Preço unitário por peça ou m³';

COMMENT ON COLUMN public.mod_erp_stock_dof_cargas.total_price IS 
  'Preço total da carga (unit_price * quantity)';

COMMENT ON COLUMN public.mod_erp_stock_dof_cargas.remaining_quantity IS 
  'Quantidade ainda disponível (não alocada em saídas). Usado para controle FIFO.';

COMMENT ON COLUMN public.mod_erp_stock_dof_cargas.entry_date IS 
  'Data de entrada da carga. Usada para ordenação FIFO.';

COMMENT ON COLUMN public.mod_erp_stock_dof_cargas.hub_company_id IS 
  'ID da empresa (hub) no sistema multi-tenant';

COMMIT;


