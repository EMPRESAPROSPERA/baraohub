-- 1. RPC de Geração de OS Ajustada
CREATE OR REPLACE FUNCTION public.generate_production_order_v2_from_quote(p_quote_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = public, mod_production, mod_crm
AS $function$
DECLARE
  v_quote RECORD;
  v_item RECORD;
  v_order_id uuid;
  v_expected_date date;
  v_new_item_id uuid;
  v_company_id UUID := 'f7e8d9c0-1234-5678-9abc-def012345678';
BEGIN
  -- Buscar orçamento
  SELECT * INTO v_quote FROM mod_crm.mod_crm_quotes WHERE id = p_quote_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Orçamento % não encontrado', p_quote_id; END IF;

  -- Validação de Tenant
  IF v_quote.hub_company_id != v_company_id THEN
    RAISE EXCEPTION 'Esta RPC é exclusiva da Barão dos Móveis';
  END IF;

  -- Definir data prevista
  v_expected_date := COALESCE(v_quote.delivery_forecast, (v_quote.created_at::date + INTERVAL '15 days')::date);

  -- Verificar se já existe OS
  SELECT id INTO v_order_id FROM mod_production.orders WHERE crm_quote_id = p_quote_id LIMIT 1;

  IF v_order_id IS NOT NULL THEN
    -- Atualizar OS existente
    UPDATE mod_production.orders
    SET customer_id = v_quote.customer_id,
        mod_customer_id = v_quote.customer_id,
        expected_finish_date = COALESCE(expected_finish_date, v_expected_date),
        payment_terms = COALESCE(v_quote.payment_terms, payment_terms),
        updated_at = now()
    WHERE id = v_order_id;
  ELSE
    -- Criar nova OS
    INSERT INTO mod_production.orders (
      hub_company_id, product_name, quantity, status, crm_quote_id, customer_id, mod_customer_id,
      expected_finish_date, payment_terms, created_at, updated_at
    ) VALUES (
      v_quote.hub_company_id,
      COALESCE(v_quote.quote_number, 'Pedido ' || substring(p_quote_id::text from 1 for 8)),
      1, 'aguardando', p_quote_id, v_quote.customer_id, v_quote.customer_id,
      v_expected_date, v_quote.payment_terms, now(), now()
    ) RETURNING id INTO v_order_id;
  END IF;

  -- Sincronizar Itens
  FOR v_item IN
    SELECT 
      COALESCE(NULLIF(product_name,''), product_sku, 'Item sem nome') AS p_name,
      product_sku, product_id, quantity, unit_price, description
    FROM mod_crm.mod_crm_quote_items 
    WHERE quote_id = p_quote_id
  LOOP
    -- Verificar se item já existe para evitar duplicidade de etapas
    SELECT id INTO v_new_item_id FROM mod_production.order_items 
    WHERE production_order_id = v_order_id AND product_name = v_item.p_name AND product_sku IS NOT DISTINCT FROM v_item.product_sku LIMIT 1;

    IF v_new_item_id IS NULL THEN
      -- Inserir novo item
      INSERT INTO mod_production.order_items (
        production_order_id, hub_company_id, product_name, product_sku, quantity, unit_price, description, status
      ) VALUES (
        v_order_id, v_quote.hub_company_id, v_item.p_name, v_item.product_sku, 
        COALESCE(v_item.quantity, 1), v_item.unit_price, v_item.description::text, 'aguardando'
      ) RETURNING id INTO v_new_item_id;

      -- Criar as 8 etapas padrão (apenas se o item for novo)
      INSERT INTO mod_production.order_steps (production_order_id, order_item_id, hub_company_id, step_name, step_order, is_completed) VALUES
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Conferência do pedido', 1, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Corte', 2, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Montagem', 3, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Lixamento', 4, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Acabamento', 5, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Pintura/Verniz', 6, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Revisão', 7, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Qualidade', 8, false);
    END IF;
  END LOOP;

  RETURN v_order_id;
END;
$function$;

-- 2. Trigger para Automação Financeira
CREATE OR REPLACE FUNCTION public.fn_moveis_trigger_finance_auto()
RETURNS TRIGGER AS $$
BEGIN
    IF (NEW.status = 'won' AND (OLD.status IS NULL OR OLD.status != 'won')) 
       AND NEW.hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        PERFORM public.create_moveis_finance_from_quote(NEW.id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_moveis_finance_auto ON mod_crm.mod_crm_quotes;
CREATE TRIGGER trg_moveis_finance_auto
AFTER UPDATE ON mod_crm.mod_crm_quotes
FOR EACH ROW
EXECUTE FUNCTION public.fn_moveis_trigger_finance_auto();

-- 3. Novas RPCs para Frontend Seguro
CREATE OR REPLACE FUNCTION public.add_moveis_order_step(
    p_item_id UUID,
    p_step_name TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_production
AS $$
DECLARE
    v_order_id UUID;
    v_company_id UUID;
    v_max_order INT;
    v_order_status TEXT;
BEGIN
    IF auth.uid() IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'Não autenticado'); END IF;

    SELECT production_order_id, hub_company_id INTO v_order_id, v_company_id 
    FROM mod_production.order_items WHERE id = p_item_id;

    IF v_order_id IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'Item não encontrado'); END IF;
    IF v_company_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN RETURN jsonb_build_object('success', false, 'error', 'Acesso negado'); END IF;

    SELECT status INTO v_order_status FROM mod_production.orders WHERE id = v_order_id;
    IF v_order_status IN ('cancelada', 'finalizado') THEN RETURN jsonb_build_object('success', false, 'error', 'OS encerrada'); END IF;

    SELECT COALESCE(MAX(step_order), 0) INTO v_max_order FROM mod_production.order_steps WHERE order_item_id = p_item_id;

    INSERT INTO mod_production.order_steps (production_order_id, order_item_id, hub_company_id, step_name, step_order, is_completed)
    VALUES (v_order_id, p_item_id, v_company_id, p_step_name, v_max_order + 1, false);

    RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_moveis_order_item(
    p_item_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_production
AS $$
DECLARE
    v_order_id UUID;
    v_company_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'Não autenticado'); END IF;

    SELECT production_order_id, hub_company_id INTO v_order_id, v_company_id 
    FROM mod_production.order_items WHERE id = p_item_id;

    IF v_order_id IS NULL THEN RETURN jsonb_build_object('success', false, 'error', 'Item não encontrado'); END IF;
    IF v_company_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN RETURN jsonb_build_object('success', false, 'error', 'Acesso negado'); END IF;

    UPDATE mod_production.order_items SET status = 'cancelado', updated_at = now() WHERE id = p_item_id;

    RETURN jsonb_build_object('success', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.add_moveis_order_step(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_moveis_order_item(UUID) TO authenticated;
