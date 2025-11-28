-- Trigger para atualizar estoque automaticamente ao inserir movimentação
CREATE OR REPLACE FUNCTION update_stock_on_movement()
RETURNS TRIGGER AS $$
DECLARE
  v_current_stock INTEGER;
  v_new_stock INTEGER;
  v_movement_type TEXT;
BEGIN
  -- Buscar estoque atual do produto
  SELECT COALESCE(stock_quantity, 0) INTO v_current_stock
  FROM public.products
  WHERE id = NEW.product_id;

  -- Obter o tipo de movimentação
  -- Tentar movement_type primeiro (padrão), senão usar type (compatibilidade)
  v_movement_type := COALESCE(NEW.movement_type, NEW.type);
  
  IF v_movement_type IS NULL THEN
    RAISE EXCEPTION 'Tipo de movimentação não pode ser NULL';
  END IF;

  -- Calcular novo estoque baseado no tipo de movimentação
  IF v_movement_type = 'entrada' OR v_movement_type = 'in' THEN
    -- Soma quantidade ao estoque
    v_new_stock := v_current_stock + NEW.quantity;
    
  ELSIF v_movement_type = 'saida' OR v_movement_type = 'out' OR v_movement_type = 'qr_code_deduction' THEN
    -- Subtrai quantidade do estoque
    v_new_stock := v_current_stock - NEW.quantity;
    
    -- Verificar se estoque ficaria negativo (permitir mas avisar)
    IF v_new_stock < 0 THEN
      RAISE WARNING 'Movimentação de saída resultará em estoque negativo: % unidades', v_new_stock;
    END IF;
    
  ELSIF v_movement_type = 'ajuste' OR v_movement_type = 'adjustment' THEN
    -- Define quantidade exata (ajuste de inventário)
    -- Se quantity for positivo, significa que estamos aumentando o estoque
    -- Se quantity for negativo, significa que estamos diminuindo o estoque
    v_new_stock := v_current_stock + NEW.quantity;
    
    IF v_new_stock < 0 THEN
      RAISE WARNING 'Ajuste resultará em estoque negativo: % unidades', v_new_stock;
    END IF;
    
  ELSE
    -- Tipo desconhecido
    RAISE EXCEPTION 'Tipo de movimentação inválido: %', v_movement_type;
  END IF;

  -- Atualizar estoque do produto
  UPDATE public.products
  SET stock_quantity = v_new_stock
  WHERE id = NEW.product_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Remover trigger antigo se existir
DROP TRIGGER IF EXISTS trigger_update_stock_on_movement ON public.stock_movements;

-- Criar trigger
CREATE TRIGGER trigger_update_stock_on_movement
AFTER INSERT ON public.stock_movements
FOR EACH ROW
EXECUTE FUNCTION update_stock_on_movement();

-- Comentário para documentação
COMMENT ON FUNCTION update_stock_on_movement() IS 'Atualiza automaticamente o stock_quantity do produto quando uma movimentação é inserida';

