-- ============================================================================
-- RENOMEAÇÃO: wood_stock_by_length → mod_estoque_produto_comprimento
-- Padronização seguindo o padrão modular do sistema
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. RENOMEAR TABELA
-- ============================================================================

ALTER TABLE public.wood_stock_by_length RENAME TO mod_estoque_produto_comprimento;

-- ============================================================================
-- 2. RENOMEAR CONSTRAINTS E PRIMARY KEY
-- ============================================================================

ALTER TABLE public.mod_estoque_produto_comprimento 
  RENAME CONSTRAINT wood_stock_by_length_pkey TO mod_estoque_produto_comprimento_pkey;

-- Renomear constraint UNIQUE
ALTER TABLE public.mod_estoque_produto_comprimento 
  RENAME CONSTRAINT wood_stock_by_length_product_id_length_key TO mod_estoque_produto_comprimento_product_length_key;

-- ============================================================================
-- 3. RENOMEAR FOREIGN KEYS
-- ============================================================================

-- Foreign key para products (que já foi renomeada para mod_estoque_produto)
ALTER TABLE public.mod_estoque_produto_comprimento 
  DROP CONSTRAINT IF EXISTS wood_stock_by_length_product_id_fkey;

ALTER TABLE public.mod_estoque_produto_comprimento 
  ADD CONSTRAINT mod_estoque_produto_comprimento_product_id_fkey 
  FOREIGN KEY (product_id) REFERENCES public.mod_estoque_produto(id) ON DELETE CASCADE;

-- Foreign key para companies
ALTER TABLE public.mod_estoque_produto_comprimento 
  DROP CONSTRAINT IF EXISTS wood_stock_by_length_company_id_fkey;

-- ============================================================================
-- 4. MIGRAR company_id → hub_company_id
-- ============================================================================

-- Adicionar hub_company_id se não existir
ALTER TABLE public.mod_estoque_produto_comprimento 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID;

-- Migrar dados de company_id para hub_company_id
UPDATE public.mod_estoque_produto_comprimento wsl
SET hub_company_id = p.hub_company_id
FROM public.mod_estoque_produto p
WHERE wsl.product_id = p.id
  AND wsl.hub_company_id IS NULL;

-- Tornar hub_company_id obrigatório
ALTER TABLE public.mod_estoque_produto_comprimento 
  ALTER COLUMN hub_company_id SET NOT NULL;

-- Adicionar foreign key para hub_company_id
ALTER TABLE public.mod_estoque_produto_comprimento 
  ADD CONSTRAINT mod_estoque_produto_comprimento_hub_company_id_fkey 
  FOREIGN KEY (hub_company_id) REFERENCES public.core_hub_companies(id);

-- Remover coluna company_id antiga (após migração)
ALTER TABLE public.mod_estoque_produto_comprimento 
  DROP COLUMN IF EXISTS company_id;

-- ============================================================================
-- 5. RENOMEAR ÍNDICES
-- ============================================================================

ALTER INDEX IF EXISTS idx_wood_stock_product 
  RENAME TO idx_mod_estoque_produto_comprimento_product;

ALTER INDEX IF EXISTS idx_wood_stock_company 
  RENAME TO idx_mod_estoque_produto_comprimento_company;

-- Criar índice para hub_company_id
CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_comprimento_hub_company 
  ON public.mod_estoque_produto_comprimento(hub_company_id);

-- Índice composto para consultas por produto e comprimento
CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_comprimento_product_length 
  ON public.mod_estoque_produto_comprimento(product_id, length);

-- ============================================================================
-- 6. RENOMEAR TRIGGER
-- ============================================================================

DROP TRIGGER IF EXISTS update_wood_stock_by_length_updated_at 
  ON public.mod_estoque_produto_comprimento;

CREATE TRIGGER update_mod_estoque_produto_comprimento_updated_at
  BEFORE UPDATE ON public.mod_estoque_produto_comprimento
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 7. ATUALIZAR RLS POLICIES
-- ============================================================================

-- Remover policies antigas
DROP POLICY IF EXISTS "Users can access wood_stock from their company" 
  ON public.mod_estoque_produto_comprimento;

DROP POLICY IF EXISTS "Admins can access all wood_stock" 
  ON public.mod_estoque_produto_comprimento;

-- Criar policies com novo padrão
CREATE POLICY "Users can access mod_estoque_produto_comprimento from their hub company"
  ON public.mod_estoque_produto_comprimento
  FOR ALL
  USING (
    hub_company_id IN (
      SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can access all mod_estoque_produto_comprimento"
  ON public.mod_estoque_produto_comprimento
  FOR ALL
  USING (public.is_admin_user());

-- ============================================================================
-- 8. ADICIONAR COMENTÁRIOS DE DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON TABLE public.mod_estoque_produto_comprimento IS 
  'Módulo Estoque > Produto Comprimento - Controle de estoque de madeira por comprimento (1.0 a 9.0m)';

COMMENT ON COLUMN public.mod_estoque_produto_comprimento.product_id IS 
  'Referência ao produto em mod_estoque_produto';

COMMENT ON COLUMN public.mod_estoque_produto_comprimento.length IS 
  'Comprimento da peça em metros (1.0 a 9.0)';

COMMENT ON COLUMN public.mod_estoque_produto_comprimento.quantity IS 
  'Quantidade de peças deste comprimento em estoque';

COMMENT ON COLUMN public.mod_estoque_produto_comprimento.hub_company_id IS 
  'ID da empresa (hub) no sistema multi-tenant';

COMMIT;


