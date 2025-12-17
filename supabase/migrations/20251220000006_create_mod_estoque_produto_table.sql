-- ============================================================================
-- CRIAR TABELA mod_estoque_produto
-- Tabela principal de produtos do módulo de estoque
-- ============================================================================

BEGIN;

-- Criar tabela mod_estoque_produto se não existir
CREATE TABLE IF NOT EXISTS public.mod_estoque_produto (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Multi-tenancy
  hub_company_id UUID NOT NULL,
  company_id UUID, -- Mantido para compatibilidade
  
  -- Informações básicas
  name TEXT NOT NULL,
  description TEXT,
  sku TEXT,
  category_id UUID,
  
  -- Estoque
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  min_stock_quantity INTEGER NOT NULL DEFAULT 0,
  
  -- Preços
  price NUMERIC(10,2),
  cost NUMERIC(10,2),
  unit_price NUMERIC(10,2),
  
  -- DOF (Documento de Origem Florestal)
  dof_lote_id UUID,
  dof_number TEXT,
  dof_color_tag TEXT,
  
  -- Madeira
  madeira_id UUID,
  wood_essence TEXT,
  wood_type TEXT,
  wood_length TEXT,
  wood_caliber TEXT,
  processing_type TEXT,
  
  -- Unidade de medida
  hub_unit_id UUID,
  unit_of_measure TEXT DEFAULT 'un',
  
  -- Outros
  qr_code TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Foreign Keys
ALTER TABLE public.mod_estoque_produto
  ADD CONSTRAINT mod_estoque_produto_hub_company_id_fkey
  FOREIGN KEY (hub_company_id) REFERENCES public.core_hub_companies(id);

ALTER TABLE public.mod_estoque_produto
  ADD CONSTRAINT mod_estoque_produto_dof_lote_id_fkey
  FOREIGN KEY (dof_lote_id) REFERENCES public.mod_erp_stock_dof_lotes(id);

-- Índices
CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_hub_company_id 
  ON public.mod_estoque_produto(hub_company_id);

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_dof_lote 
  ON public.mod_estoque_produto(dof_lote_id) 
  WHERE dof_lote_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_sku 
  ON public.mod_estoque_produto(sku) 
  WHERE sku IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_is_active 
  ON public.mod_estoque_produto(is_active) 
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_company_active_stock 
  ON public.mod_estoque_produto(hub_company_id, is_active, stock_quantity);

-- Trigger para updated_at
DROP TRIGGER IF EXISTS update_mod_estoque_produto_updated_at ON public.mod_estoque_produto;
CREATE TRIGGER update_mod_estoque_produto_updated_at
  BEFORE UPDATE ON public.mod_estoque_produto
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Habilitar RLS
ALTER TABLE public.mod_estoque_produto ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'mod_estoque_produto' 
    AND policyname = 'Users can access mod_estoque_produto from their company'
  ) THEN
    CREATE POLICY "Users can access mod_estoque_produto from their company"
    ON public.mod_estoque_produto
    FOR SELECT
    USING (
      hub_company_id = (SELECT public.get_user_company_id())
      OR EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'superadmin')
        AND profiles.is_active = true
      )
    );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'mod_estoque_produto' 
    AND policyname = 'Users can insert mod_estoque_produto for their company'
  ) THEN
    CREATE POLICY "Users can insert mod_estoque_produto for their company"
    ON public.mod_estoque_produto
    FOR INSERT
    WITH CHECK (
      hub_company_id = (SELECT public.get_user_company_id())
      OR EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'superadmin')
        AND profiles.is_active = true
      )
    );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'mod_estoque_produto' 
    AND policyname = 'Users can update mod_estoque_produto for their company'
  ) THEN
    CREATE POLICY "Users can update mod_estoque_produto for their company"
    ON public.mod_estoque_produto
    FOR UPDATE
    USING (
      hub_company_id = (SELECT public.get_user_company_id())
      OR EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'superadmin')
        AND profiles.is_active = true
      )
    );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'mod_estoque_produto' 
    AND policyname = 'Users can delete mod_estoque_produto for their company'
  ) THEN
    CREATE POLICY "Users can delete mod_estoque_produto for their company"
    ON public.mod_estoque_produto
    FOR DELETE
    USING (
      hub_company_id = (SELECT public.get_user_company_id())
      OR EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'superadmin')
        AND profiles.is_active = true
      )
    );
  END IF;
END $$;

-- Comentários
COMMENT ON TABLE public.mod_estoque_produto IS 
  'Módulo Estoque > Produto - Cadastro de produtos com controle de estoque';

COMMENT ON COLUMN public.mod_estoque_produto.hub_company_id IS 
  'ID da empresa (hub) no sistema multi-tenant';

COMMENT ON COLUMN public.mod_estoque_produto.dof_lote_id IS 
  'DOF principal/ativo vinculado ao produto. Obrigatório para produtos de madeira nativa (tipo_origem = nativa).
   Referência ao lote DOF que está atualmente fornecendo estoque para este produto.';

COMMIT;

