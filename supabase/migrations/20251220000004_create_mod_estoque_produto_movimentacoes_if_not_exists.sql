-- ============================================================================
-- CRIAR TABELA mod_estoque_produto_movimentacoes SE NÃO EXISTIR
-- Esta migration garante que a tabela existe com a estrutura correta
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. CRIAR TABELA SE NÃO EXISTIR
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.mod_estoque_produto_movimentacoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hub_company_id UUID NOT NULL,
  product_id UUID NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  movement_type TEXT NOT NULL CHECK (movement_type IN ('entrada', 'saida', 'ajuste', 'in', 'out', 'adjustment', 'qr_code_deduction')),
  quantity NUMERIC NOT NULL CHECK (quantity > 0),
  unit TEXT DEFAULT 'un',
  unit_price NUMERIC(10,2),
  total_amount NUMERIC(10,2),
  reason TEXT,
  notes TEXT,
  reference_id UUID,
  dof_carga_id UUID,
  cost_center TEXT,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. ADICIONAR FOREIGN KEYS
-- ============================================================================

-- Foreign key para mod_estoque_produto (só se a tabela existir)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'mod_estoque_produto'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'mod_estoque_produto_movimentacoes_product_id_fkey'
      AND table_name = 'mod_estoque_produto_movimentacoes'
    ) THEN
      ALTER TABLE public.mod_estoque_produto_movimentacoes
        ADD CONSTRAINT mod_estoque_produto_movimentacoes_product_id_fkey
        FOREIGN KEY (product_id) REFERENCES public.mod_estoque_produto(id);
    END IF;
  END IF;
END $$;

-- Foreign key para core_hub_companies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'mod_estoque_produto_movimentacoes_hub_company_id_fkey'
    AND table_name = 'mod_estoque_produto_movimentacoes'
  ) THEN
    ALTER TABLE public.mod_estoque_produto_movimentacoes
      ADD CONSTRAINT mod_estoque_produto_movimentacoes_hub_company_id_fkey
      FOREIGN KEY (hub_company_id) REFERENCES public.core_hub_companies(id);
  END IF;
END $$;

-- Foreign key para mod_erp_stock_dof_cargas (se dof_carga_id foi adicionado)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_estoque_produto_movimentacoes' 
    AND column_name = 'dof_carga_id'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'mod_estoque_produto_movimentacoes_dof_carga_id_fkey'
      AND table_name = 'mod_estoque_produto_movimentacoes'
    ) THEN
      ALTER TABLE public.mod_estoque_produto_movimentacoes
        ADD CONSTRAINT mod_estoque_produto_movimentacoes_dof_carga_id_fkey
        FOREIGN KEY (dof_carga_id) REFERENCES public.mod_erp_stock_dof_cargas(id);
    END IF;
  END IF;
END $$;

-- ============================================================================
-- 3. CRIAR ÍNDICES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_movimentacoes_hub_company_id 
  ON public.mod_estoque_produto_movimentacoes(hub_company_id);

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_movimentacoes_product_id 
  ON public.mod_estoque_produto_movimentacoes(product_id);

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_movimentacoes_created_at 
  ON public.mod_estoque_produto_movimentacoes(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_movimentacoes_movement_type 
  ON public.mod_estoque_produto_movimentacoes(movement_type);

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_movimentacoes_reference 
  ON public.mod_estoque_produto_movimentacoes(reference_id) 
  WHERE reference_id IS NOT NULL;

-- Índice para dof_carga_id (se a coluna existir)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_estoque_produto_movimentacoes' 
    AND column_name = 'dof_carga_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_movimentacoes_dof_carga 
      ON public.mod_estoque_produto_movimentacoes(dof_carga_id) 
      WHERE dof_carga_id IS NOT NULL;
    
    CREATE INDEX IF NOT EXISTS idx_movimentacoes_dof_carga_date 
      ON public.mod_estoque_produto_movimentacoes(dof_carga_id, created_at DESC) 
      WHERE dof_carga_id IS NOT NULL;
  END IF;
END $$;

-- ============================================================================
-- 4. CRIAR TRIGGERS
-- ============================================================================

-- Trigger para calcular total_amount
CREATE OR REPLACE FUNCTION calculate_total_amount()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.unit_price IS NOT NULL AND NEW.quantity IS NOT NULL THEN
    NEW.total_amount := NEW.unit_price * NEW.quantity;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_calculate_total_amount_mod_estoque_produto_movimentacoes 
  ON public.mod_estoque_produto_movimentacoes;

CREATE TRIGGER trigger_calculate_total_amount_mod_estoque_produto_movimentacoes
  BEFORE INSERT OR UPDATE ON public.mod_estoque_produto_movimentacoes
  FOR EACH ROW
  EXECUTE FUNCTION calculate_total_amount();

-- Trigger para updated_at
DROP TRIGGER IF EXISTS update_mod_estoque_produto_movimentacoes_updated_at 
  ON public.mod_estoque_produto_movimentacoes;

CREATE TRIGGER update_mod_estoque_produto_movimentacoes_updated_at
  BEFORE UPDATE ON public.mod_estoque_produto_movimentacoes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 5. HABILITAR RLS
-- ============================================================================

ALTER TABLE public.mod_estoque_produto_movimentacoes ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 6. CRIAR POLÍTICAS RLS
-- ============================================================================

-- Política para usuários acessarem movimentações de sua empresa
DROP POLICY IF EXISTS "Users can access mod_estoque_produto_movimentacoes from their hub company" 
  ON public.mod_estoque_produto_movimentacoes;

CREATE POLICY "Users can access mod_estoque_produto_movimentacoes from their hub company"
  ON public.mod_estoque_produto_movimentacoes
  FOR ALL
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = auth.uid()
    )
  );

-- Política para admins acessarem todas as movimentações
DROP POLICY IF EXISTS "Admins can access all mod_estoque_produto_movimentacoes" 
  ON public.mod_estoque_produto_movimentacoes;

CREATE POLICY "Admins can access all mod_estoque_produto_movimentacoes"
  ON public.mod_estoque_produto_movimentacoes
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
      AND role IN ('superadmin', 'admin')
    )
  );

-- ============================================================================
-- 7. ADICIONAR COMENTÁRIOS
-- ============================================================================

COMMENT ON TABLE public.mod_estoque_produto_movimentacoes IS 
  'Módulo Estoque > Produto Movimentações - Histórico de entradas, saídas e ajustes de estoque';

COMMENT ON COLUMN public.mod_estoque_produto_movimentacoes.hub_company_id IS 
  'ID da empresa (hub) no sistema multi-tenant';

COMMENT ON COLUMN public.mod_estoque_produto_movimentacoes.product_id IS 
  'Referência ao produto em mod_estoque_produto';

COMMENT ON COLUMN public.mod_estoque_produto_movimentacoes.dof_carga_id IS 
  'Referência opcional à carga DOF relacionada a esta movimentação. Permite rastreabilidade completa: saber de qual DOF originou cada movimentação de estoque.';

COMMIT;

