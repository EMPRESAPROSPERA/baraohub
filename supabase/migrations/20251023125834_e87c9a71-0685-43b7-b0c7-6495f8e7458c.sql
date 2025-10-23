-- ============================================================
-- FASE 1 & 2 & 4 & 5: Automações Críticas (P0/P1) - CORRIGIDO
-- ============================================================

-- 1. Trigger: Baixa automática de estoque quando orçamento é ganho
CREATE OR REPLACE FUNCTION auto_deduct_stock_on_quote_won()
RETURNS TRIGGER AS $$
DECLARE
  item RECORD;
  product_record RECORD;
BEGIN
  -- Só processa se mudou para 'won'
  IF NEW.status = 'won' AND (OLD.status IS NULL OR OLD.status != 'won') THEN
    
    -- Para cada item do orçamento
    FOR item IN 
      SELECT * FROM quote_items WHERE quote_id = NEW.id
    LOOP
      -- Buscar produto pelo código SKU
      SELECT * INTO product_record
      FROM products 
      WHERE company_id = NEW.company_id 
        AND (sku = item.product_code OR name = item.product_name)
      LIMIT 1;
      
      -- Se encontrou o produto, fazer a baixa
      IF FOUND THEN
        -- Atualizar estoque do produto
        UPDATE products 
        SET stock_quantity = stock_quantity - item.quantity,
            updated_at = now()
        WHERE id = product_record.id;
        
        -- Registrar movimento de estoque
        INSERT INTO stock_movements (
          product_id,
          user_id,
          movement_type,
          quantity,
          reason,
          reference_id,
          created_at
        ) VALUES (
          product_record.id,
          COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::UUID),
          'out',
          item.quantity::INTEGER,
          'Baixa automática - Orçamento #' || NEW.id || ' ganho',
          NEW.id,
          now()
        );
      END IF;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_auto_deduct_stock_on_quote_won ON quotes;
CREATE TRIGGER trigger_auto_deduct_stock_on_quote_won
  AFTER UPDATE ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION auto_deduct_stock_on_quote_won();

-- 2. Trigger: Criar COGS automaticamente quando receita é lançada
CREATE OR REPLACE FUNCTION create_cogs_on_revenue()
RETURNS TRIGGER AS $$
DECLARE
  quote_record RECORD;
  total_cogs NUMERIC := 0;
  cogs_account_id UUID;
  item RECORD;
  product_record RECORD;
  item_cost NUMERIC;
BEGIN
  -- Só processa se for receita e tiver source_ref de quote
  IF NEW.type = 'receita' AND NEW.source_ref LIKE 'quote:%' THEN
    
    -- Buscar o orçamento
    SELECT * INTO quote_record 
    FROM quotes 
    WHERE id = REPLACE(NEW.source_ref, 'quote:', '')::UUID;
    
    IF FOUND THEN
      -- Calcular COGS baseado nos itens
      FOR item IN 
        SELECT * FROM quote_items WHERE quote_id = quote_record.id
      LOOP
        -- Tentar usar calc_snapshot primeiro
        IF item.calc_snapshot IS NOT NULL AND item.calc_snapshot->>'direct_cost' IS NOT NULL THEN
          item_cost := (item.calc_snapshot->>'direct_cost')::NUMERIC * item.quantity;
        ELSE
          -- Buscar custo do produto
          SELECT cost INTO product_record
          FROM products 
          WHERE company_id = quote_record.company_id 
            AND (sku = item.product_code OR name = item.product_name)
          LIMIT 1;
          
          IF FOUND THEN
            item_cost := COALESCE(product_record.cost, 0) * item.quantity;
          ELSE
            item_cost := 0;
          END IF;
        END IF;
        
        total_cogs := total_cogs + item_cost;
      END LOOP;
      
      -- Buscar conta contábil de COGS
      SELECT id INTO cogs_account_id
      FROM chart_of_accounts
      WHERE company_id = NEW.company_id 
        AND code LIKE '3.%' 
        AND category = 'custo'
      LIMIT 1;
      
      -- Criar lançamento de COGS (despesa) se houver custo
      IF total_cogs > 0 THEN
        INSERT INTO cash_entries (
          company_id,
          type,
          account,
          amount,
          date,
          description,
          source_ref,
          chart_account_id,
          status,
          created_at
        ) VALUES (
          NEW.company_id,
          'despesa',
          'COGS',
          total_cogs,
          NEW.date,
          'COGS - Orçamento #' || quote_record.id,
          'quote:' || quote_record.id || ':cogs',
          cogs_account_id,
          'efetivado',
          now()
        );
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_create_cogs_on_revenue ON cash_entries;
CREATE TRIGGER trigger_create_cogs_on_revenue
  AFTER INSERT ON cash_entries
  FOR EACH ROW
  EXECUTE FUNCTION create_cogs_on_revenue();

-- 3. Trigger: Prevenir estoque negativo
CREATE OR REPLACE FUNCTION prevent_negative_stock()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.stock_quantity < 0 THEN
    RAISE EXCEPTION 'Estoque não pode ficar negativo. Produto: %, Quantidade tentada: %', 
      NEW.name, NEW.stock_quantity
    USING HINT = 'Verifique a disponibilidade do produto antes de realizar a venda';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_prevent_negative_stock ON products;
CREATE TRIGGER trigger_prevent_negative_stock
  BEFORE UPDATE ON products
  FOR EACH ROW
  WHEN (NEW.stock_quantity < OLD.stock_quantity)
  EXECUTE FUNCTION prevent_negative_stock();

-- 4. Função: Validar margem mínima ao ganhar orçamento
CREATE OR REPLACE FUNCTION validate_min_mc_on_quote()
RETURNS TRIGGER AS $$
DECLARE
  item RECORD;
  item_mc_percent NUMERIC;
  min_mc NUMERIC := 18.0; -- 18% padrão
BEGIN
  -- Só valida se mudou para 'won'
  IF NEW.status = 'won' AND (OLD.status IS NULL OR OLD.status != 'won') THEN
    
    -- Para cada item, verificar MC%
    FOR item IN 
      SELECT * FROM quote_items WHERE quote_id = NEW.id
    LOOP
      -- Validar MC% se existir no snapshot
      IF item.calc_snapshot IS NOT NULL AND item.calc_snapshot->>'mc_percent' IS NOT NULL THEN
        item_mc_percent := (item.calc_snapshot->>'mc_percent')::NUMERIC;
        
        -- Validar
        IF item_mc_percent < min_mc THEN
          RAISE WARNING 'ATENÇÃO: Produto "%" com MC de %.2f%% está abaixo do mínimo de %.2f%%', 
            item.product_name, item_mc_percent, min_mc
          USING HINT = 'Considere revisar o preço ou desconto aplicado';
        END IF;
      END IF;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_validate_min_mc_on_quote ON quotes;
CREATE TRIGGER trigger_validate_min_mc_on_quote
  BEFORE UPDATE ON quotes
  FOR EACH ROW
  EXECUTE FUNCTION validate_min_mc_on_quote();

-- 5. Adicionar índices para performance
CREATE INDEX IF NOT EXISTS idx_quote_items_quote_id ON quote_items(quote_id);
CREATE INDEX IF NOT EXISTS idx_quote_items_product_code ON quote_items(product_code);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_company_name ON products(company_id, name);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_id ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_reference ON stock_movements(reference_id);
CREATE INDEX IF NOT EXISTS idx_cash_entries_source_ref ON cash_entries(source_ref);
CREATE INDEX IF NOT EXISTS idx_cost_profiles_product_id ON cost_profiles(product_id);