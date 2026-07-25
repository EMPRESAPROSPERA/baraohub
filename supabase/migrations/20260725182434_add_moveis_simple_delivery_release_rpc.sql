-- Simple Móveis delivery release contract.
-- The payment/signal flow remains the sole creator of a fulfillment plan.
-- This RPC lets a company admin confirm that all requirements are ready, or
-- authorize a documented partial delivery. Sellers never receive write access.

CREATE OR REPLACE FUNCTION public.request_moveis_delivery_release(
  p_order_id uuid,
  p_mode text,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'mod_supply', 'core'
AS $function$
DECLARE
  v_plan mod_supply.order_fulfillment_plans%ROWTYPE;
  v_previous_status text;
BEGIN
  IF p_order_id IS NULL THEN
    RAISE EXCEPTION 'Ordem de produção é obrigatória';
  END IF;

  IF p_mode NOT IN ('all_ready', 'partial') THEN
    RAISE EXCEPTION 'Modo de liberação inválido';
  END IF;

  IF NOT mod_supply.fulfillment_user_is_admin() THEN
    RAISE EXCEPTION 'Somente administrador pode liberar entrega';
  END IF;

  SELECT *
    INTO v_plan
    FROM mod_supply.order_fulfillment_plans
   WHERE production_order_id = p_order_id
     AND deleted_at IS NULL
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION
      'Plano ainda não foi ativado pelo sinal. Confirme o pagamento no pedido antes de liberar a entrega.';
  END IF;

  IF NOT mod_supply.fulfillment_company_is_moveis(v_plan.hub_company_id)
     OR NOT mod_supply.fulfillment_user_has_company(v_plan.hub_company_id) THEN
    RAISE EXCEPTION 'Plano inexistente ou acesso negado';
  END IF;

  IF p_mode = 'partial' THEN
    IF NULLIF(btrim(p_note), '') IS NULL THEN
      RAISE EXCEPTION 'Informe o motivo da entrega parcial';
    END IF;

    IF v_plan.status = 'partially_released'
       AND v_plan.partial_delivery_reason = p_note THEN
      RETURN jsonb_build_object(
        'success', true,
        'mode', 'partial',
        'already_released', true,
        'plan_id', v_plan.id
      );
    END IF;

    RETURN public.authorize_moveis_partial_delivery(p_order_id, p_note);
  END IF;

  IF v_plan.status IN ('ready', 'released') THEN
    RETURN jsonb_build_object(
      'success', true,
      'mode', 'all_ready',
      'already_released', true,
      'plan_id', v_plan.id
    );
  END IF;

  IF EXISTS (
    SELECT 1
      FROM mod_supply.order_fulfillment_requirements requirement
     WHERE requirement.plan_id = v_plan.id
       AND requirement.deleted_at IS NULL
       AND requirement.status <> 'cancelled'
       AND NOT (
         requirement.status = 'ready'
         AND requirement.quantity_ready >= requirement.quantity_required
         AND (
           requirement.requirement_type <> 'supplier_order'
           OR requirement.inspection_status = 'approved'
         )
       )
  ) THEN
    RAISE EXCEPTION
      'Existem itens ainda não prontos. Atualize os itens ou use entrega parcial com justificativa.';
  END IF;

  v_previous_status := v_plan.status;

  UPDATE mod_supply.order_fulfillment_plans
     SET status = 'ready'
   WHERE id = v_plan.id;

  INSERT INTO mod_supply.order_fulfillment_events (
    hub_company_id, plan_id, event_type, previous_status, new_status, notes
  ) VALUES (
    v_plan.hub_company_id,
    v_plan.id,
    'all_ready_release_confirmed',
    v_previous_status,
    'ready',
    NULLIF(btrim(p_note), '')
  );

  RETURN jsonb_build_object(
    'success', true,
    'mode', 'all_ready',
    'already_released', false,
    'plan_id', v_plan.id
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.request_moveis_delivery_release(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.request_moveis_delivery_release(uuid, text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.request_moveis_delivery_release(uuid, text, text) TO authenticated;
