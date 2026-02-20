-- Adicionar colunas de status e notas nos itens de contagem
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inventory_count_items' AND column_name = 'status') THEN
        ALTER TABLE public.inventory_count_items ADD COLUMN status text DEFAULT 'pending' CHECK (status IN ('pending', 'adjusted', 'ignored'));
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inventory_count_items' AND column_name = 'notes') THEN
        ALTER TABLE public.inventory_count_items ADD COLUMN notes text;
    END IF;
END $$;

-- Atualizar Trigger de Estoque para suportar 'ajuste_inventario'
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
    
  ELSIF v_movement_type = 'ajuste' OR v_movement_type = 'adjustment' OR v_movement_type = 'ajuste_inventario' THEN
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

-- RPC: Aplicar Ajuste de Inventário (Item Individual)
CREATE OR REPLACE FUNCTION apply_inventory_adjustment(
  p_item_id uuid,
  p_adjustment_quantity numeric, -- Diferença (pode ser negativa ou positiva)
  p_reason text,
  p_user_id uuid
) RETURNS jsonb AS $$
DECLARE
  v_item record;
  v_movement_id uuid;
BEGIN
  -- 1. Buscar o item
  SELECT * INTO v_item
  FROM inventory_count_items
  WHERE id = p_item_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item de inventário não encontrado.';
  END IF;

  IF v_item.status = 'adjusted' THEN
    RAISE EXCEPTION 'Este item já foi ajustado.';
  END IF;

  -- 2. Criar movimentação de estoque
  INSERT INTO mod_estoque_produto_movimentacoes (
    product_id,
    hub_company_id,
    movement_type,
    quantity,
    reason,
    user_id,
    reference_id, -- Link to inventory item
    created_at
  ) VALUES (
    v_item.product_id,
    v_item.hub_company_id,
    'ajuste_inventario',
    p_adjustment_quantity,
    p_reason,
    p_user_id,
    p_item_id,
    now()
  ) RETURNING id INTO v_movement_id;

  -- 3. Atualizar status do item
  UPDATE inventory_count_items
  SET 
    status = 'adjusted',
    updated_at = now(),
    updated_by = p_user_id
  WHERE id = p_item_id;

  RETURN jsonb_build_object(
    'success', true,
    'movement_id', v_movement_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC: Ignorar Divergência
CREATE OR REPLACE FUNCTION ignore_inventory_divergence(
  p_item_id uuid,
  p_reason text,
  p_user_id uuid
) RETURNS jsonb AS $$
BEGIN
  UPDATE inventory_count_items
  SET 
    status = 'ignored',
    notes = p_reason,
    updated_at = now(),
    updated_by = p_user_id
  WHERE id = p_item_id;

  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC: Fechar Ciclo de Inventário
CREATE OR REPLACE FUNCTION close_inventory_cycle(
  p_cycle_id uuid,
  p_user_id uuid
) RETURNS jsonb AS $$
DECLARE
  v_pending_count int;
BEGIN
  -- 1. Verificar se há itens pendentes (com divergência não tratada)
  -- Considera pendente se: status = 'pending' AND variance != 0
  -- Se variance == 0, implicitamente está OK, mas idealmente deveríamos marcar tudo como 'completed' ou similar.
  -- Para simplificar, vamos permitir fechar se não houver divergências pendentes 'não tratadas'.
  
  SELECT COUNT(*) INTO v_pending_count
  FROM inventory_count_items
  WHERE cycle_id = p_cycle_id
    AND status = 'pending'
    AND variance <> 0;

  IF v_pending_count > 0 THEN
    RAISE EXCEPTION 'Ainda existem % itens com divergência não tratada. Ajuste ou ignore-os antes de fechar.', v_pending_count;
  END IF;

  -- 2. Fechar ciclo
  UPDATE inventory_cycles
  SET 
    status = 'closed',
    closed_at = now(),
    notes = 'Inventário finalizado com sucesso.',
    opened_by = COALESCE(opened_by, p_user_id) -- Apenas para garantir q não quebra se for null, mas idealmente mantem o original
  WHERE id = p_cycle_id;

  RETURN jsonb_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
