-- ============================================================================
-- TRIGGER PARA ATUALIZAR current_quantity DO LOTE DOF
-- Quando uma carga é criada, atualizada ou deletada, recalcula o saldo do lote
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. FUNÇÃO PARA RECALCULAR current_quantity DO LOTE DOF
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_recalculate_dof_lote_current_quantity(p_dof_lote_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_initial_quantity NUMERIC;
  v_total_volume_distributed NUMERIC;
  v_new_current_quantity NUMERIC;
BEGIN
  -- Buscar quantidade inicial do lote
  SELECT initial_quantity INTO v_initial_quantity
  FROM mod_erp_stock_dof_lotes
  WHERE id = p_dof_lote_id;
  
  IF v_initial_quantity IS NULL THEN
    RAISE EXCEPTION 'Lote DOF não encontrado: %', p_dof_lote_id;
  END IF;
  
  -- Calcular volume total distribuído (soma de todas as cargas)
  SELECT COALESCE(SUM(volume_m3), 0) INTO v_total_volume_distributed
  FROM mod_erp_stock_dof_cargas
  WHERE dof_lote_id = p_dof_lote_id;
  
  -- Calcular novo saldo: quantidade inicial MENOS volume distribuído
  v_new_current_quantity := v_initial_quantity - v_total_volume_distributed;
  
  -- Garantir que não fique negativo
  IF v_new_current_quantity < 0 THEN
    v_new_current_quantity := 0;
  END IF;
  
  -- Atualizar current_quantity do lote
  UPDATE mod_erp_stock_dof_lotes
  SET current_quantity = v_new_current_quantity,
      updated_at = now()
  WHERE id = p_dof_lote_id;
  
  -- Log para debug (opcional, pode ser removido em produção)
  RAISE NOTICE 'Lote DOF %: initial_quantity=%, total_volume_distributed=%, new_current_quantity=%', 
    p_dof_lote_id, v_initial_quantity, v_total_volume_distributed, v_new_current_quantity;
END;
$$;

COMMENT ON FUNCTION fn_recalculate_dof_lote_current_quantity(UUID) IS 
  'Recalcula o current_quantity do lote DOF baseado na quantidade inicial menos o volume total distribuído em cargas. 
   O saldo atual = quantidade inicial - soma(volume_m3 de todas as cargas criadas).';

-- ============================================================================
-- 2. TRIGGER: Após INSERT em mod_erp_stock_dof_cargas
-- ============================================================================

CREATE OR REPLACE FUNCTION trigger_update_dof_lote_on_carga_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Recalcular current_quantity do lote quando uma carga é criada
  PERFORM fn_recalculate_dof_lote_current_quantity(NEW.dof_lote_id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_dof_lote_on_carga_insert ON mod_erp_stock_dof_cargas;

CREATE TRIGGER trg_update_dof_lote_on_carga_insert
  AFTER INSERT ON mod_erp_stock_dof_cargas
  FOR EACH ROW
  EXECUTE FUNCTION trigger_update_dof_lote_on_carga_insert();

-- ============================================================================
-- 3. TRIGGER: Após UPDATE em mod_erp_stock_dof_cargas
-- ============================================================================

CREATE OR REPLACE FUNCTION trigger_update_dof_lote_on_carga_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Recalcular current_quantity do lote quando uma carga é atualizada
  -- (pode acontecer se volume_m3 for alterado)
  IF OLD.volume_m3 IS DISTINCT FROM NEW.volume_m3 OR OLD.dof_lote_id IS DISTINCT FROM NEW.dof_lote_id THEN
    -- Se mudou o lote, atualizar ambos
    IF OLD.dof_lote_id IS DISTINCT FROM NEW.dof_lote_id THEN
      PERFORM fn_recalculate_dof_lote_current_quantity(OLD.dof_lote_id);
    END IF;
    PERFORM fn_recalculate_dof_lote_current_quantity(NEW.dof_lote_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_dof_lote_on_carga_update ON mod_erp_stock_dof_cargas;

CREATE TRIGGER trg_update_dof_lote_on_carga_update
  AFTER UPDATE ON mod_erp_stock_dof_cargas
  FOR EACH ROW
  EXECUTE FUNCTION trigger_update_dof_lote_on_carga_update();

-- ============================================================================
-- 4. TRIGGER: Após DELETE em mod_erp_stock_dof_cargas
-- ============================================================================

CREATE OR REPLACE FUNCTION trigger_update_dof_lote_on_carga_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Recalcular current_quantity do lote quando uma carga é deletada
  PERFORM fn_recalculate_dof_lote_current_quantity(OLD.dof_lote_id);
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_dof_lote_on_carga_delete ON mod_erp_stock_dof_cargas;

CREATE TRIGGER trg_update_dof_lote_on_carga_delete
  AFTER DELETE ON mod_erp_stock_dof_cargas
  FOR EACH ROW
  EXECUTE FUNCTION trigger_update_dof_lote_on_carga_delete();

-- ============================================================================
-- 5. RECALCULAR SALDOS DE TODOS OS LOTES EXISTENTES
-- ============================================================================

DO $$
DECLARE
  v_lote_id UUID;
BEGIN
  -- Recalcular current_quantity para todos os lotes existentes
  FOR v_lote_id IN 
    SELECT id FROM mod_erp_stock_dof_lotes
  LOOP
    PERFORM fn_recalculate_dof_lote_current_quantity(v_lote_id);
  END LOOP;
  
  RAISE NOTICE 'Saldos recalculados para todos os lotes DOF existentes';
END;
$$;

COMMIT;

