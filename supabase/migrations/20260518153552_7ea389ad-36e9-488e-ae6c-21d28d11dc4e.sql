CREATE OR REPLACE FUNCTION public.send_moveis_order_to_quality(p_order_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_order record;
BEGIN
  SELECT *
  INTO v_order
  FROM mod_production.orders
  WHERE id = p_order_id
    AND hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678';

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'OS não encontrada ou empresa inválida'
    );
  END IF;

  UPDATE mod_production.orders
  SET status = 'quality_check',
      updated_at = now()
  WHERE id = p_order_id;

  UPDATE mod_production.order_items
  SET status = 'qualidade',
      updated_at = now()
  WHERE production_order_id = p_order_id
    AND status != 'cancelado';

  RETURN jsonb_build_object(
    'success', true,
    'production_order_id', p_order_id,
    'status_atual', 'quality_check',
    'message', 'OS enviada para qualidade'
  );
END;
$function$;


CREATE OR REPLACE FUNCTION public.approve_moveis_quality(
  p_order_id uuid,
  p_responsible_name text,
  p_checklist jsonb,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_order record;
  v_delivery_id uuid;
BEGIN
  SELECT *
  INTO v_order
  FROM mod_production.orders
  WHERE id = p_order_id
    AND hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678';

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'OS não encontrada ou empresa inválida'
    );
  END IF;

  SELECT id
  INTO v_delivery_id
  FROM mod_logistics.deliveries
  WHERE order_id = p_order_id
  LIMIT 1;

  IF v_delivery_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'delivery_id', v_delivery_id,
      'message', 'Entrega já existente para esta OS'
    );
  END IF;

  INSERT INTO mod_production.quality_control (
    production_order_id,
    hub_company_id,
    status,
    inspection_notes,
    checklist_data,
    inspected_at
  ) VALUES (
    p_order_id,
    v_order.hub_company_id,
    'approve',
    p_note,
    COALESCE(p_checklist, '{}'::jsonb) || jsonb_build_object('responsible_name', p_responsible_name),
    now()
  );

  UPDATE mod_production.orders
  SET status = 'finalizado',
      updated_at = now()
  WHERE id = p_order_id;

  UPDATE mod_production.order_items
  SET status = 'concluido',
      updated_at = now()
  WHERE production_order_id = p_order_id
    AND status != 'cancelado';

  INSERT INTO mod_logistics.deliveries (
    hub_company_id,
    hub_unit_id,
    customer_id,
    mod_customer_id,
    order_id,
    status,
    notes,
    created_at,
    updated_at
  ) VALUES (
    v_order.hub_company_id,
    v_order.hub_unit_id,
    v_order.customer_id,
    v_order.mod_customer_id,
    p_order_id,
    'pending',
    'ID OP: ' || p_order_id::text,
    now(),
    now()
  )
  RETURNING id INTO v_delivery_id;

  RETURN jsonb_build_object(
    'success', true,
    'delivery_id', v_delivery_id,
    'message', 'Qualidade aprovada e entrega criada'
  );
END;
$function$;