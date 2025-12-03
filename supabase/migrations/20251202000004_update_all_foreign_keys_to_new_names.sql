-- ============================================================================
-- ATUALIZAR TODAS AS FOREIGN KEYS PARA NOVOS NOMES DE TABELAS
-- Garantir que todas as referências usem os nomes padronizados
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. ATUALIZAR FKs QUE REFERENCIAM mod_estoque_produto (antiga products)
-- ============================================================================

-- Tabela: mod_estoque_produto_comprimento
ALTER TABLE public.mod_estoque_produto_comprimento 
  DROP CONSTRAINT IF EXISTS wood_stock_by_length_product_id_fkey;

ALTER TABLE public.mod_estoque_produto_comprimento 
  ADD CONSTRAINT mod_estoque_produto_comprimento_product_id_fkey 
  FOREIGN KEY (product_id) REFERENCES public.mod_estoque_produto(id) ON DELETE CASCADE;

-- Tabela: mod_estoque_produto_movimentacoes
ALTER TABLE public.mod_estoque_produto_movimentacoes 
  DROP CONSTRAINT IF EXISTS stock_movements_product_id_fkey;

ALTER TABLE public.mod_estoque_produto_movimentacoes 
  DROP CONSTRAINT IF EXISTS mod_estoque_produto_movimentacoes_product_id_fkey;

ALTER TABLE public.mod_estoque_produto_movimentacoes 
  ADD CONSTRAINT mod_estoque_produto_movimentacoes_product_id_fkey 
  FOREIGN KEY (product_id) REFERENCES public.mod_estoque_produto(id) ON DELETE CASCADE;

-- Tabela: mod_erp_stock_dof_lotes (product_id será removido depois)
-- Por enquanto atualizar a FK
ALTER TABLE public.mod_erp_stock_dof_lotes 
  DROP CONSTRAINT IF EXISTS mod_erp_stock_dof_lotes_product_id_fkey;

ALTER TABLE public.mod_erp_stock_dof_lotes 
  DROP CONSTRAINT IF EXISTS fk_dof_lotes_product;

-- Temporariamente adicionar FK (será removida na próxima migration)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_erp_stock_dof_lotes' 
    AND column_name = 'product_id'
  ) THEN
    ALTER TABLE public.mod_erp_stock_dof_lotes 
      ADD CONSTRAINT mod_erp_stock_dof_lotes_product_id_fkey 
      FOREIGN KEY (product_id) REFERENCES public.mod_estoque_produto(id);
  END IF;
END $$;

-- ============================================================================
-- 2. ATUALIZAR FKs QUE REFERENCIAM mod_estoque_especies_catalogo
-- ============================================================================

-- Tabela: mod_erp_stock_dof_lotes
ALTER TABLE public.mod_erp_stock_dof_lotes 
  DROP CONSTRAINT IF EXISTS mod_erp_stock_dof_lotes_species_id_fkey;

ALTER TABLE public.mod_erp_stock_dof_lotes 
  ADD CONSTRAINT mod_erp_stock_dof_lotes_species_id_fkey 
  FOREIGN KEY (species_id) REFERENCES public.mod_estoque_especies_catalogo(id);

-- ============================================================================
-- 3. ATUALIZAR FKs QUE REFERENCIAM mod_estoque_produto_madeira
-- ============================================================================

-- Tabela: mod_estoque_produto
ALTER TABLE public.mod_estoque_produto 
  DROP CONSTRAINT IF EXISTS products_madeira_id_fkey;

ALTER TABLE public.mod_estoque_produto 
  DROP CONSTRAINT IF EXISTS mod_estoque_produto_madeira_id_fkey;

ALTER TABLE public.mod_estoque_produto 
  ADD CONSTRAINT mod_estoque_produto_madeira_id_fkey 
  FOREIGN KEY (madeira_id) REFERENCES public.mod_estoque_produto_madeira(id);

-- ============================================================================
-- 4. VERIFICAR E ATUALIZAR FKs EM OUTRAS TABELAS DO SISTEMA
-- ============================================================================

-- Tabela: quote_items (se existir)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = 'quote_items'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'quote_items' 
    AND column_name = 'product_id'
  ) THEN
    ALTER TABLE public.quote_items 
      DROP CONSTRAINT IF EXISTS quote_items_product_id_fkey;
    
    ALTER TABLE public.quote_items 
      ADD CONSTRAINT quote_items_product_id_fkey 
      FOREIGN KEY (product_id) REFERENCES public.mod_estoque_produto(id);
  END IF;
END $$;

-- Tabela: order_items (se existir)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = 'order_items'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'order_items' 
    AND column_name = 'product_id'
  ) THEN
    ALTER TABLE public.order_items 
      DROP CONSTRAINT IF EXISTS order_items_product_id_fkey;
    
    ALTER TABLE public.order_items 
      ADD CONSTRAINT order_items_product_id_fkey 
      FOREIGN KEY (product_id) REFERENCES public.mod_estoque_produto(id);
  END IF;
END $$;

-- ============================================================================
-- 5. ATUALIZAR FUNÇÕES QUE REFERENCIAM TABELAS ANTIGAS
-- ============================================================================

-- Função: update_stock_on_movement (já atualizada na migration de renomeação)
-- Apenas garantir que está usando os nomes corretos

-- Função: prevent_negative_stock
CREATE OR REPLACE FUNCTION prevent_negative_stock()
RETURNS TRIGGER 
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.stock_quantity < 0 THEN
    RAISE EXCEPTION 'Estoque não pode ficar negativo. Produto: %, Quantidade tentada: %', 
      NEW.name, NEW.stock_quantity
    USING HINT = 'Verifique a disponibilidade do produto antes de realizar a venda';
  END IF;
  RETURN NEW;
END;
$$;

-- Recriar trigger se necessário
DROP TRIGGER IF EXISTS trigger_prevent_negative_stock ON public.mod_estoque_produto;

CREATE TRIGGER trigger_prevent_negative_stock
  BEFORE UPDATE ON public.mod_estoque_produto
  FOR EACH ROW
  WHEN (NEW.stock_quantity IS DISTINCT FROM OLD.stock_quantity)
  EXECUTE FUNCTION prevent_negative_stock();

-- ============================================================================
-- 6. DOCUMENTAÇÃO DE FOREIGN KEYS
-- ============================================================================

-- Adicionar comentários nas foreign keys criadas
COMMENT ON CONSTRAINT mod_estoque_produto_comprimento_product_id_fkey 
  ON public.mod_estoque_produto_comprimento IS 
  'Referência ao produto no catálogo (mod_estoque_produto)';

COMMENT ON CONSTRAINT mod_estoque_produto_movimentacoes_product_id_fkey 
  ON public.mod_estoque_produto_movimentacoes IS 
  'Referência ao produto no catálogo (mod_estoque_produto)';

COMMENT ON CONSTRAINT mod_estoque_produto_madeira_id_fkey 
  ON public.mod_estoque_produto IS 
  'Referência à madeira no catálogo de madeiras (mod_estoque_produto_madeira)';

COMMIT;


