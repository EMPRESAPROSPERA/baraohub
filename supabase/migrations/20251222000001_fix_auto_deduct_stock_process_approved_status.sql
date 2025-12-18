-- ============================================================================
-- CORRIGIR auto_deduct_stock_on_quote_won PARA PROCESSAR STATUS 'approved'
-- Quando um orçamento é marcado como 'approved' (ganho), também deve processar DOF
-- ============================================================================

BEGIN;

-- ============================================================================
-- FUNÇÃO: auto_deduct_stock_on_quote_won (CORRIGIDA)
-- Agora processa tanto 'won' quanto 'approved' como status de ganho
-- ============================================================================

CREATE OR REPLACE FUNCTION auto_deduct_stock_on_quote_won()
RETURNS TRIGGER AS $$
DECLARE
  item RECORD;
  product_record RECORD;
  v_movement_id UUID;
  v_has_dof BOOLEAN := false;
  v_tipo_origem TEXT;
  v_dof_result RECORD;
  v_hub_company_id UUID;
  v_is_won_status BOOLEAN;
BEGIN
  -- Verificar se mudou para 'won' OU 'approved' (ambos significam ganho)
  v_is_won_status := (NEW.status = 'won' OR NEW.status = 'approved');
  
  -- Só processa se mudou para status de ganho e não estava nesse status antes
  IF v_is_won_status AND (OLD.status IS NULL OR (OLD.status != 'won' AND OLD.status != 'approved')) THEN
    
    -- Obter hub_company_id do orçamento (NEW já tem os dados)
    v_hub_company_id := COALESCE(NEW.hub_company_id, NEW.company_id);
    
    -- Para cada item do orçamento
    FOR item IN 
      SELECT * FROM mod_comercial_orcamentos_itens WHERE quote_id = NEW.id
    LOOP
      -- Buscar produto pelo código SKU ou nome
      SELECT 
        p.*,
        m.tipo_origem
      INTO product_record
      FROM mod_estoque_produto p
      LEFT JOIN mod_estoque_produto_madeira m ON p.madeira_id = m.id
      WHERE p.hub_company_id = v_hub_company_id
        AND (p.sku = item.product_code OR p.name = item.product_name)
      LIMIT 1;
      
      -- Se encontrou o produto
      IF FOUND THEN
        -- Verificar se tem DOF (dof_lote_id IS NOT NULL ou tipo_origem = 'nativa')
        v_has_dof := (product_record.dof_lote_id IS NOT NULL);
        
        -- Se não tem dof_lote_id mas é madeira nativa, também considerar como DOF
        IF NOT v_has_dof AND product_record.madeira_id IS NOT NULL THEN
          v_tipo_origem := product_record.tipo_origem;
          IF v_tipo_origem = 'nativa' THEN
            v_has_dof := true;
          END IF;
        END IF;
        
        -- Criar movimentação de estoque primeiro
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
          product_record.id,
          COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::UUID),
          'saida',
          item.quantity::NUMERIC,
          'Baixa automática - Orçamento #' || NEW.id || ' ganho',
          NEW.id,
          v_hub_company_id,
          now()
        ) RETURNING id INTO v_movement_id;
        
        -- Se tem DOF, processar saída com FIFO automático
        IF v_has_dof THEN
          BEGIN
            -- Processar saída DOF com FIFO automático
            -- fn_process_dof_saida retorna TABLE (saida_id, carga_id, quantity_allocated)
            FOR v_dof_result IN
              SELECT * FROM fn_process_dof_saida(
                p_product_id := product_record.id,
                p_quantity := item.quantity::NUMERIC,
                p_exit_type := 'venda',
                p_exit_date := CURRENT_DATE,
                p_hub_company_id := v_hub_company_id,
                p_created_by := COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::UUID),
                p_notes := 'Baixa automática - Orçamento #' || NEW.id || ' ganho',
                p_manual_carga_ids := NULL, -- NULL = FIFO automático
                p_movement_id := v_movement_id
              )
            LOOP
              -- Atualizar movimentação com dof_carga_id da primeira carga alocada
              -- (pode ter múltiplas cargas se quantidade for grande)
              UPDATE mod_estoque_produto_movimentacoes
              SET dof_carga_id = v_dof_result.carga_id
              WHERE id = v_movement_id
                AND dof_carga_id IS NULL; -- Só atualizar se ainda não tiver
              
              EXIT; -- Pegar apenas a primeira carga para vincular à movimentação
            END LOOP;
          EXCEPTION
            WHEN OTHERS THEN
              -- Se falhar processamento DOF, registrar erro mas continuar
              -- (não bloquear a baixa de estoque)
              RAISE WARNING 'Erro ao processar saída DOF para produto %: %', 
                product_record.name, SQLERRM;
          END;
        END IF;
        
        -- Atualizar estoque do produto (sempre, independente de DOF)
        UPDATE mod_estoque_produto 
        SET stock_quantity = stock_quantity - item.quantity,
            updated_at = now()
        WHERE id = product_record.id;
      END IF;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- COMENTÁRIOS
-- ============================================================================

COMMENT ON FUNCTION auto_deduct_stock_on_quote_won() IS 
'Trigger function que processa baixa automática de estoque quando orçamento é ganho.
Processa quando status muda para ''won'' OU ''approved'' (ambos significam ganho).

Para produtos com DOF (dof_lote_id IS NOT NULL ou tipo_origem = ''nativa''):
  - Chama fn_process_dof_saida() com FIFO automático
  - Registra em mod_erp_stock_dof_saidas
  - Atualiza remaining_quantity das cargas DOF
  - Vincula movimentação à carga DOF

Para produtos sem DOF:
  - Apenas atualiza estoque e cria movimentação normalmente

Executado AFTER UPDATE em mod_comercial_orcamentos_propostas quando status muda para ''won'' ou ''approved''.';

COMMIT;

