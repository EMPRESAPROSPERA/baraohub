DO $$
DECLARE
  v_os_id            uuid := '56a0e88f-1fb8-48d0-92c6-b13d61511ab9';
  v_hub_moveis       uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
  v_user             uuid := '9b805071-1a73-4f3e-82de-4cd1f2537e3f';
  v_os_hub           uuid;
  v_os_status        text;
  v_os_order_id      uuid;
  v_new_order_id     uuid;
  v_updated          int;
BEGIN
  -- 1) OS existe?
  SELECT hub_company_id, status, order_id
    INTO v_os_hub, v_os_status, v_os_order_id
  FROM mod_production.orders
  WHERE id = v_os_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ABORT: OS % nao encontrada', v_os_id;
  END IF;

  -- 2) Hub correto (Moveis)
  IF v_os_hub IS DISTINCT FROM v_hub_moveis THEN
    RAISE EXCEPTION 'ABORT: hub_company_id da OS (%) diferente do hub Moveis (%)', v_os_hub, v_hub_moveis;
  END IF;

  -- 3) Status = quality_check
  IF v_os_status <> 'quality_check' THEN
    RAISE EXCEPTION 'ABORT: status da OS = %, esperado quality_check', v_os_status;
  END IF;

  -- 4) order_id ja preenchido? nada a fazer (evita pedido orfao em re-execucao)
  IF v_os_order_id IS NOT NULL THEN
    RAISE EXCEPTION 'ABORT: OS ja possui order_id = %, nada a corrigir', v_os_order_id;
  END IF;

  -- 5) Criar pedido comercial minimo
  INSERT INTO mod_crm.mod_crm_orders (
    user_id, customer_name, total_amount, status, hub_company_id, notes
  ) VALUES (
    v_user,
    '200',
    0,
    'pending',
    v_hub_moveis,
    'PEDIDO CRIADO POR CORRECAO OPERACIONAL. OS: 56a0e88f-1fb8-48d0-92c6-b13d61511ab9. CRM_QUOTE_ORFAO: 521ab92b-c53c-4f93-84be-bd267142e6e3. total_amount=0 pois OS nao possui coluna de valor. Criado para desbloquear fluxo Qualidade -> Logistica.'
  ) RETURNING id INTO v_new_order_id;

  -- 6) Atualizar apenas order_id (+ updated_at) na MESMA OS, com guarda dupla
  UPDATE mod_production.orders
     SET order_id   = v_new_order_id,
         updated_at = now()
   WHERE id = v_os_id
     AND order_id IS NULL
     AND hub_company_id = v_hub_moveis
     AND status = 'quality_check';

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated <> 1 THEN
    RAISE EXCEPTION 'ABORT: UPDATE afetou % linhas (esperado 1). Rollback automatico.', v_updated;
  END IF;

  RAISE NOTICE 'OK: new_commercial_order_id=%, rows_updated=%', v_new_order_id, v_updated;
END $$;