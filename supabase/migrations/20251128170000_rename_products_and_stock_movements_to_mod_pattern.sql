-- ============================================================================
-- RENOMEAÇÃO DAS TABELAS products E stock_movements PARA PADRÃO mod_estoque_produto
-- Padronização seguindo o padrão modular do sistema
-- ============================================================================
-- products → mod_estoque_produto
-- stock_movements → mod_estoque_produto_movimentacoes
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. RENOMEAR TABELA products → mod_estoque_produto
-- ============================================================================

ALTER TABLE public.products RENAME TO mod_estoque_produto;

-- Renomear Primary Key
ALTER TABLE public.mod_estoque_produto 
  RENAME CONSTRAINT products_pkey TO mod_estoque_produto_pkey;

-- Renomear Unique Constraints
ALTER TABLE public.mod_estoque_produto 
  RENAME CONSTRAINT products_sku_key TO mod_estoque_produto_sku_key;

-- Renomear Foreign Keys
ALTER TABLE public.mod_estoque_produto 
  RENAME CONSTRAINT products_company_id_fkey TO mod_estoque_produto_company_id_fkey;

ALTER TABLE public.mod_estoque_produto 
  RENAME CONSTRAINT products_hub_company_id_fkey TO mod_estoque_produto_hub_company_id_fkey;

ALTER TABLE public.mod_estoque_produto 
  RENAME CONSTRAINT products_hub_unit_id_fkey TO mod_estoque_produto_hub_unit_id_fkey;

ALTER TABLE public.mod_estoque_produto 
  RENAME CONSTRAINT products_category_id_fkey TO mod_estoque_produto_category_id_fkey;

ALTER TABLE public.mod_estoque_produto 
  RENAME CONSTRAINT products_madeira_id_fkey TO mod_estoque_produto_madeira_id_fkey;

-- Renomear Índices
ALTER INDEX IF EXISTS products_pkey RENAME TO mod_estoque_produto_pkey;
ALTER INDEX IF EXISTS products_sku_key RENAME TO mod_estoque_produto_sku_key;
ALTER INDEX IF EXISTS idx_products_company_active_stock RENAME TO idx_mod_estoque_produto_company_active_stock;
ALTER INDEX IF EXISTS idx_products_company_name RENAME TO idx_mod_estoque_produto_company_name;
ALTER INDEX IF EXISTS idx_products_dof RENAME TO idx_mod_estoque_produto_dof;
ALTER INDEX IF EXISTS idx_products_hub_company RENAME TO idx_mod_estoque_produto_hub_company;
ALTER INDEX IF EXISTS idx_products_hub_company_id RENAME TO idx_mod_estoque_produto_hub_company_id;
ALTER INDEX IF EXISTS idx_products_hub_unit RENAME TO idx_mod_estoque_produto_hub_unit;
ALTER INDEX IF EXISTS idx_products_madeira_id RENAME TO idx_mod_estoque_produto_madeira_id;
ALTER INDEX IF EXISTS idx_products_processing_type RENAME TO idx_mod_estoque_produto_processing_type;
ALTER INDEX IF EXISTS idx_products_qr_code RENAME TO idx_mod_estoque_produto_qr_code;
ALTER INDEX IF EXISTS idx_products_sku RENAME TO idx_mod_estoque_produto_sku;
ALTER INDEX IF EXISTS idx_products_unit_measure RENAME TO idx_mod_estoque_produto_unit_measure;
ALTER INDEX IF EXISTS idx_products_wood_caliber RENAME TO idx_mod_estoque_produto_wood_caliber;
ALTER INDEX IF EXISTS idx_products_wood_essence RENAME TO idx_mod_estoque_produto_wood_essence;
ALTER INDEX IF EXISTS idx_products_wood_length RENAME TO idx_mod_estoque_produto_wood_length;
ALTER INDEX IF EXISTS idx_products_wood_type RENAME TO idx_mod_estoque_produto_wood_type;

-- Renomear Triggers
ALTER TRIGGER audit_company_access_products ON public.mod_estoque_produto 
  RENAME TO audit_company_access_mod_estoque_produto;

ALTER TRIGGER audit_products_changes ON public.mod_estoque_produto 
  RENAME TO audit_mod_estoque_produto_changes;

ALTER TRIGGER trigger_prevent_negative_stock ON public.mod_estoque_produto 
  RENAME TO trigger_prevent_negative_stock_mod_estoque_produto;

ALTER TRIGGER update_products_updated_at ON public.mod_estoque_produto 
  RENAME TO update_mod_estoque_produto_updated_at;

-- Renomear Políticas RLS (se existirem)
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'mod_estoque_produto' 
    AND policyname = 'Users can access products from their company'
  ) THEN
    ALTER POLICY "Users can access products from their company" ON public.mod_estoque_produto 
      RENAME TO "Users can access mod_estoque_produto from their company";
  END IF;
END $$;

-- Atualizar Comentários
COMMENT ON TABLE public.mod_estoque_produto IS 'Módulo Estoque > Produto - Cadastro de produtos com controle de estoque';
COMMENT ON COLUMN public.mod_estoque_produto.hub_company_id IS 'ID da empresa (hub) no sistema multi-tenant';

-- ============================================================================
-- 2. RENOMEAR TABELA stock_movements → mod_estoque_produto_movimentacoes
-- ============================================================================

ALTER TABLE public.stock_movements RENAME TO mod_estoque_produto_movimentacoes;

-- Renomear Primary Key
ALTER TABLE public.mod_estoque_produto_movimentacoes 
  RENAME CONSTRAINT stock_movements_pkey TO mod_estoque_produto_movimentacoes_pkey;

-- Renomear Foreign Keys
ALTER TABLE public.mod_estoque_produto_movimentacoes 
  RENAME CONSTRAINT stock_movements_product_id_fkey TO mod_estoque_produto_movimentacoes_product_id_fkey;

ALTER TABLE public.mod_estoque_produto_movimentacoes 
  RENAME CONSTRAINT stock_movements_user_id_fkey TO mod_estoque_produto_movimentacoes_user_id_fkey;

-- Renomear Índices
ALTER INDEX IF EXISTS stock_movements_pkey RENAME TO mod_estoque_produto_movimentacoes_pkey;
ALTER INDEX IF EXISTS idx_stock_movements_created_at RENAME TO idx_mod_estoque_produto_movimentacoes_created_at;
ALTER INDEX IF EXISTS idx_stock_movements_hub_company_id RENAME TO idx_mod_estoque_produto_movimentacoes_hub_company_id;
ALTER INDEX IF EXISTS idx_stock_movements_product_id RENAME TO idx_mod_estoque_produto_movimentacoes_product_id;
ALTER INDEX IF EXISTS idx_stock_movements_reference RENAME TO idx_mod_estoque_produto_movimentacoes_reference;

-- Renomear Triggers
ALTER TRIGGER trigger_calculate_total_amount ON public.mod_estoque_produto_movimentacoes 
  RENAME TO trigger_calculate_total_amount_mod_estoque_produto_movimentacoes;

ALTER TRIGGER trigger_update_stock_on_movement ON public.mod_estoque_produto_movimentacoes 
  RENAME TO trigger_update_stock_on_movement_mod_estoque_produto_movimentacoes;

ALTER TRIGGER update_stock_movements_updated_at ON public.mod_estoque_produto_movimentacoes 
  RENAME TO update_mod_estoque_produto_movimentacoes_updated_at;

-- Renomear Políticas RLS
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'mod_estoque_produto_movimentacoes' 
    AND policyname = 'Users can access stock_movements from their hub company'
  ) THEN
    ALTER POLICY "Users can access stock_movements from their hub company" ON public.mod_estoque_produto_movimentacoes 
      RENAME TO "Users can access mod_estoque_produto_movimentacoes from their hub company";
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'mod_estoque_produto_movimentacoes' 
    AND policyname = 'Admins can access all stock_movements'
  ) THEN
    ALTER POLICY "Admins can access all stock_movements" ON public.mod_estoque_produto_movimentacoes 
      RENAME TO "Admins can access all mod_estoque_produto_movimentacoes";
  END IF;
END $$;

-- Atualizar Comentários
COMMENT ON TABLE public.mod_estoque_produto_movimentacoes IS 'Módulo Estoque > Produto Movimentações - Histórico de entradas, saídas e ajustes de estoque';
COMMENT ON COLUMN public.mod_estoque_produto_movimentacoes.product_id IS 'Referência ao produto em mod_estoque_produto';
COMMENT ON COLUMN public.mod_estoque_produto_movimentacoes.hub_company_id IS 'ID da empresa (hub) no sistema multi-tenant';

-- ============================================================================
-- 3. ATUALIZAR FOREIGN KEYS DE OUTRAS TABELAS QUE REFERENCIAM products
-- ============================================================================

-- Atualizar foreign key em mod_erp_stock_dof_lotes
ALTER TABLE public.mod_erp_stock_dof_lotes 
  DROP CONSTRAINT IF EXISTS fk_dof_lotes_product;

ALTER TABLE public.mod_erp_stock_dof_lotes 
  ADD CONSTRAINT fk_dof_lotes_product 
  FOREIGN KEY (product_id) 
  REFERENCES public.mod_estoque_produto(id);

-- Atualizar foreign key em wood_stock_by_length
ALTER TABLE public.wood_stock_by_length 
  DROP CONSTRAINT IF EXISTS wood_stock_by_length_product_id_fkey;

ALTER TABLE public.wood_stock_by_length 
  ADD CONSTRAINT wood_stock_by_length_product_id_fkey 
  FOREIGN KEY (product_id) 
  REFERENCES public.mod_estoque_produto(id);

-- Atualizar foreign key em mod_estoque_produto_movimentacoes (já renomeada acima)
ALTER TABLE public.mod_estoque_produto_movimentacoes 
  DROP CONSTRAINT IF EXISTS mod_estoque_produto_movimentacoes_product_id_fkey;

ALTER TABLE public.mod_estoque_produto_movimentacoes 
  ADD CONSTRAINT mod_estoque_produto_movimentacoes_product_id_fkey 
  FOREIGN KEY (product_id) 
  REFERENCES public.mod_estoque_produto(id);

-- ============================================================================
-- 4. ATUALIZAR FUNÇÕES QUE REFERENCIAM AS TABELAS
-- ============================================================================

-- Atualizar função update_stock_on_movement
CREATE OR REPLACE FUNCTION update_stock_on_movement()
RETURNS TRIGGER 
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_current_stock INTEGER;
  v_new_stock INTEGER;
  v_movement_type TEXT;
BEGIN
  -- Buscar estoque atual do produto
  SELECT COALESCE(stock_quantity, 0) INTO v_current_stock
  FROM public.mod_estoque_produto
  WHERE id = NEW.product_id;

  -- Obter o tipo de movimentação
  v_movement_type := COALESCE(NEW.movement_type, NEW.type);
  
  IF v_movement_type IS NULL THEN
    RAISE EXCEPTION 'Tipo de movimentação não pode ser NULL';
  END IF;

  -- Calcular novo estoque baseado no tipo de movimentação
  IF v_movement_type = 'entrada' OR v_movement_type = 'in' THEN
    v_new_stock := v_current_stock + NEW.quantity;
    
  ELSIF v_movement_type = 'saida' OR v_movement_type = 'out' OR v_movement_type = 'qr_code_deduction' THEN
    v_new_stock := v_current_stock - NEW.quantity;
    
    IF v_new_stock < 0 THEN
      RAISE WARNING 'Movimentação de saída resultará em estoque negativo: % unidades', v_new_stock;
    END IF;
    
  ELSIF v_movement_type = 'ajuste' OR v_movement_type = 'adjustment' THEN
    v_new_stock := v_current_stock + NEW.quantity;
    
    IF v_new_stock < 0 THEN
      RAISE WARNING 'Ajuste resultará em estoque negativo: % unidades', v_new_stock;
    END IF;
    
  ELSE
    RAISE EXCEPTION 'Tipo de movimentação inválido: %', v_movement_type;
  END IF;

  -- Atualizar estoque do produto
  UPDATE public.mod_estoque_produto
  SET stock_quantity = v_new_stock
  WHERE id = NEW.product_id;

  RETURN NEW;
END;
$$;

-- Atualizar função prevent_negative_stock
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

-- Atualizar função auto_deduct_stock_on_quote_won (se existir)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'auto_deduct_stock_on_quote_won') THEN
    EXECUTE '
    CREATE OR REPLACE FUNCTION auto_deduct_stock_on_quote_won()
    RETURNS TRIGGER AS $func$
    DECLARE
      item RECORD;
      product_record RECORD;
    BEGIN
      IF NEW.status = ''won'' AND (OLD.status IS NULL OR OLD.status != ''won'') THEN
        FOR item IN 
          SELECT * FROM quote_items WHERE quote_id = NEW.id
        LOOP
          SELECT * INTO product_record
          FROM mod_estoque_produto 
          WHERE company_id = NEW.company_id 
            AND (sku = item.product_code OR name = item.product_name)
          LIMIT 1;
          
          IF FOUND THEN
            UPDATE mod_estoque_produto 
            SET stock_quantity = stock_quantity - item.quantity,
                updated_at = now()
            WHERE id = product_record.id;
            
            INSERT INTO mod_estoque_produto_movimentacoes (
              product_id,
              user_id,
              movement_type,
              quantity,
              reason,
              reference_id,
              created_at
            ) VALUES (
              product_record.id,
              COALESCE(auth.uid(), ''00000000-0000-0000-0000-000000000000''::UUID),
              ''out'',
              item.quantity::INTEGER,
              ''Baixa automática - Orçamento #'' || NEW.id || '' ganho'',
              NEW.id,
              now()
            );
          END IF;
        END LOOP;
      END IF;
      
      RETURN NEW;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;
    ';
  END IF;
END $$;

-- ============================================================================
-- 5. ATUALIZAR VIEW v_products_by_species
-- ============================================================================

DROP VIEW IF EXISTS public.v_products_by_species;

CREATE VIEW public.v_products_by_species AS
SELECT 
  p.id AS product_id,
  p.name AS product_name,
  p.sku,
  p.description,
  p.unit_of_measure,
  p.price,
  p.processing_type,
  p.hub_company_id,
  p.company_id,
  p.is_active,
  p.wood_essence,
  sc.id AS species_id,
  sc.popular_name,
  sc.scientific_name
FROM public.mod_estoque_produto p
JOIN public.species_catalog sc ON (
  lower(TRIM(BOTH FROM p.wood_essence)) = lower(TRIM(BOTH FROM sc.popular_name))
  AND p.hub_company_id = sc.hub_company_id
)
WHERE p.is_active = true
ORDER BY sc.popular_name, p.name;

COMMENT ON VIEW public.v_products_by_species IS 'View que relaciona produtos (mod_estoque_produto) com o catálogo de espécies';

-- ============================================================================
-- 6. VERIFICAR E ATUALIZAR OUTRAS REFERÊNCIAS (RPCs, outras funções)
-- ============================================================================

-- Nota: Outras funções e RPCs que referenciam essas tabelas serão atualizadas
-- automaticamente pelo PostgreSQL quando usarem os nomes antigos ou novos,
-- mas é recomendado verificar manualmente funções personalizadas.

COMMIT;

