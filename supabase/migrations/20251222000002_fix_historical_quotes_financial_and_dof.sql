-- ============================================================================
-- CORRIGIR DADOS HISTÓRICOS: Orçamentos ganhos sem entrada financeira e DOF
-- Data: 22/12/2025
-- Descrição: Cria entradas financeiras e processa DOF para orçamentos ganhos
--            que foram marcados antes da implementação automática
-- ============================================================================

BEGIN;

-- ============================================================================
-- FUNÇÃO: fix_historical_quotes_financial_and_dof
-- Processa orçamentos ganhos que não têm entrada financeira ou DOF processado
-- ============================================================================

CREATE OR REPLACE FUNCTION fix_historical_quotes_financial_and_dof()
RETURNS TABLE (
  quote_id UUID,
  action TEXT,
  result TEXT
) AS $$
DECLARE
  quote_record RECORD;
  v_financial_entry_id UUID;
  v_payment_terms_desc TEXT;
  v_is_cash_payment BOOLEAN;
  v_financial_status TEXT;
  v_item RECORD;
  v_product_record RECORD;
  v_movement_id UUID;
  v_has_dof BOOLEAN;
  v_tipo_origem TEXT;
  v_dof_result RECORD;
  v_hub_company_id UUID;
  v_installments_count INTEGER;
  v_installment_amount NUMERIC;
  v_due_date DATE;
  v_system_user_id UUID;
BEGIN
  -- Obter primeiro usuário do sistema como usuário padrão para correções históricas
  SELECT id INTO v_system_user_id
  FROM auth.users
  ORDER BY created_at ASC
  LIMIT 1;
  
  IF v_system_user_id IS NULL THEN
    RAISE EXCEPTION 'Nenhum usuário encontrado no sistema';
  END IF;
  -- Para cada orçamento ganho sem entrada financeira
  FOR quote_record IN
    SELECT q.*
    FROM mod_comercial_orcamentos_propostas q
    WHERE q.status IN ('approved', 'won')
      AND q.financial_entry_id IS NULL
    ORDER BY q.updated_at DESC
  LOOP
    v_hub_company_id := COALESCE(quote_record.hub_company_id, quote_record.company_id);
    
    -- ========================================================================
    -- 1. CRIAR ENTRADA FINANCEIRA
    -- ========================================================================
    
    -- Buscar descrição das condições de pagamento
    v_payment_terms_desc := quote_record.payment_terms::TEXT;
    IF quote_record.payment_terms IS NOT NULL AND LENGTH(quote_record.payment_terms::TEXT) < 100 THEN
      -- Se payment_terms é um ID, buscar descrição
      SELECT COALESCE(description, name) INTO v_payment_terms_desc
      FROM payment_terms
      WHERE id = quote_record.payment_terms::UUID
      LIMIT 1;
    END IF;
    
    IF v_payment_terms_desc IS NULL THEN
      v_payment_terms_desc := 'A combinar';
    END IF;
    
    -- Determinar se é pagamento à vista
    v_is_cash_payment := LOWER(v_payment_terms_desc) LIKE '%à vista%' OR 
                         LOWER(v_payment_terms_desc) LIKE '%a vista%' OR
                         LOWER(v_payment_terms_desc) LIKE '%vista%';
    
    v_financial_status := CASE WHEN v_is_cash_payment THEN 'concluída' ELSE 'pendente' END;
    
    -- Criar entrada financeira
    INSERT INTO mod_financeiro_lancamentos_caixa (
      hub_company_id,
      company_id,
      date,
      type,
      account,
      amount,
      description,
      source_ref,
      status,
      customer_supplier_id,
      payment_method_id
    ) VALUES (
      v_hub_company_id,
      v_hub_company_id,
      quote_record.updated_at::DATE,
      'receita',
      'Vendas',
      COALESCE(quote_record.total, 0),
      'Receita do orçamento aprovado - ' || COALESCE(quote_record.customer_name, 'Cliente'),
      'ORÇ-' || quote_record.id::TEXT,
      v_financial_status,
      quote_record.customer_id,
      quote_record.payment_method_id
    ) RETURNING id INTO v_financial_entry_id;
    
    -- Atualizar orçamento com financial_entry_id
    UPDATE mod_comercial_orcamentos_propostas
    SET financial_entry_id = v_financial_entry_id
    WHERE id = quote_record.id;
    
    RETURN QUERY SELECT quote_record.id, 'financial_entry'::TEXT, 'Criada entrada financeira: ' || v_financial_entry_id::TEXT;
    
    -- ========================================================================
    -- 2. CRIAR PARCELAS SE NÃO FOR À VISTA
    -- ========================================================================
    
    IF NOT v_is_cash_payment AND v_payment_terms_desc IS NOT NULL THEN
      -- Tentar extrair número de parcelas
      v_installments_count := NULL;
      
      -- Padrão: "3x sem juros" ou "3 parcelas"
      IF v_payment_terms_desc ~* '(\d+)\s*x' THEN
        v_installments_count := (regexp_match(v_payment_terms_desc, '(\d+)\s*x'))[1]::INTEGER;
      ELSIF v_payment_terms_desc ~* '(\d+)\s*parcela' THEN
        v_installments_count := (regexp_match(v_payment_terms_desc, '(\d+)\s*parcela'))[1]::INTEGER;
      END IF;
      
      IF v_installments_count IS NOT NULL AND v_installments_count > 1 THEN
        v_installment_amount := (COALESCE(quote_record.total, quote_record.total_value, 0) / v_installments_count);
        
        -- Verificar se já existem parcelas
        IF NOT EXISTS (SELECT 1 FROM order_installments WHERE mod_quote_id = quote_record.id) THEN
          -- Criar parcelas
          FOR i IN 1..v_installments_count LOOP
            v_due_date := quote_record.updated_at::DATE + (i * 30);
            
            INSERT INTO order_installments (
              company_id,
              mod_quote_id,
              installment_number,
              due_date,
              amount,
              payment_method_id,
              status
            ) VALUES (
              v_hub_company_id,
              quote_record.id,
              i,
              v_due_date,
              CASE 
                WHEN i = v_installments_count 
                THEN COALESCE(quote_record.total, quote_record.total_value, 0) - (v_installment_amount * (v_installments_count - 1))
                ELSE v_installment_amount
              END,
              quote_record.payment_method_id,
              'pending'
            );
          END LOOP;
          
          RETURN QUERY SELECT quote_record.id, 'installments'::TEXT, 'Criadas ' || v_installments_count::TEXT || ' parcelas';
        END IF;
      END IF;
    END IF;
    
    -- ========================================================================
    -- 3. PROCESSAR DOF E MOVIMENTAÇÕES DE ESTOQUE
    -- ========================================================================
    
    -- Para cada item do orçamento
    FOR v_item IN
      SELECT i.* FROM mod_comercial_orcamentos_itens i WHERE i.quote_id = quote_record.id
    LOOP
      -- Buscar produto
      SELECT 
        p.*,
        m.tipo_origem
      INTO v_product_record
      FROM mod_estoque_produto p
      LEFT JOIN mod_estoque_produto_madeira m ON p.madeira_id = m.id
      WHERE p.hub_company_id = v_hub_company_id
        AND (p.sku = v_item.product_code OR p.name = v_item.product_name)
      LIMIT 1;
      
      IF FOUND THEN
        -- Verificar se já existe movimentação para este item
        IF NOT EXISTS (
          SELECT 1 FROM mod_estoque_produto_movimentacoes 
          WHERE reference_id = quote_record.id 
            AND product_id = v_product_record.id
        ) THEN
          -- Criar movimentação de estoque
          INSERT INTO mod_estoque_produto_movimentacoes (
            product_id,
            user_id,
            movement_type,
            quantity,
            reason,
            reference_id,
            hub_company_id,
            created_at
          ) VALUES (
            v_product_record.id,
            COALESCE(auth.uid(), v_system_user_id),
            'saida',
            v_item.quantity::NUMERIC,
            'Baixa automática - Orçamento #' || quote_record.id || ' ganho (correção histórica)',
            quote_record.id,
            v_hub_company_id,
            quote_record.updated_at
          ) RETURNING id INTO v_movement_id;
          
          RETURN QUERY SELECT quote_record.id, 'movement'::TEXT, 'Criada movimentação: ' || v_movement_id::TEXT;
          
          -- Verificar se tem DOF
          v_has_dof := (v_product_record.dof_lote_id IS NOT NULL);
          
          IF NOT v_has_dof AND v_product_record.madeira_id IS NOT NULL THEN
            v_tipo_origem := v_product_record.tipo_origem;
            IF v_tipo_origem = 'nativa' THEN
              v_has_dof := true;
            END IF;
          END IF;
          
          -- Se tem DOF, processar saída
          IF v_has_dof THEN
            BEGIN
              -- Verificar se já existe saída DOF para esta movimentação
              IF NOT EXISTS (
                SELECT 1 FROM mod_erp_stock_dof_saidas 
                WHERE movement_id = v_movement_id
              ) THEN
                -- Processar saída DOF com FIFO automático
                FOR v_dof_result IN
                  SELECT * FROM fn_process_dof_saida(
                    p_product_id := v_product_record.id,
                    p_quantity := v_item.quantity::NUMERIC,
                    p_exit_type := 'venda',
                    p_exit_date := quote_record.updated_at::DATE,
                    p_hub_company_id := v_hub_company_id,
                    p_created_by := '00000000-0000-0000-0000-000000000000'::UUID,
                    p_notes := 'Baixa automática - Orçamento #' || quote_record.id || ' ganho (correção histórica)',
                    p_manual_carga_ids := NULL,
                    p_movement_id := v_movement_id
                  )
                LOOP
                  -- Atualizar movimentação com dof_carga_id
                  UPDATE mod_estoque_produto_movimentacoes
                  SET dof_carga_id = v_dof_result.carga_id
                  WHERE id = v_movement_id
                    AND dof_carga_id IS NULL;
                  
                  EXIT;
                END LOOP;
                
                RETURN QUERY SELECT quote_record.id, 'dof_saida'::TEXT, 'Processada saída DOF para produto: ' || v_product_record.name;
              END IF;
            EXCEPTION
              WHEN OTHERS THEN
                RETURN QUERY SELECT quote_record.id, 'dof_error'::TEXT, 'Erro ao processar DOF: ' || SQLERRM;
            END;
          END IF;
          
          -- Atualizar estoque do produto (se ainda não foi atualizado)
          UPDATE mod_estoque_produto 
          SET stock_quantity = GREATEST(0, stock_quantity - v_item.quantity),
              updated_at = now()
          WHERE id = v_product_record.id;
        END IF;
      END IF;
    END LOOP;
  END LOOP;
  
  RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- EXECUTAR CORREÇÃO
-- ============================================================================

-- Executar função para corrigir dados históricos
SELECT * FROM fix_historical_quotes_financial_and_dof();

-- ============================================================================
-- COMENTÁRIOS
-- ============================================================================

COMMENT ON FUNCTION fix_historical_quotes_financial_and_dof() IS 
'Função para corrigir dados históricos de orçamentos ganhos que não têm:
- Entrada financeira criada
- Parcelas criadas (se aplicável)
- Movimentações de estoque
- Saídas DOF processadas

Executa correção retroativa para orçamentos marcados como ganho antes da implementação automática.';

COMMIT;

