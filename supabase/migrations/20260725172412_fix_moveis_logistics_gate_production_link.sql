-- Móveis-only correction for the logistics release gate.
--
-- Automatic Móveis deliveries are linked by production_order_id. The former
-- gate only searched the legacy commercial order_id, which is NULL for the
-- automatic flow and consequently blocked valid scheduling transitions.
--
-- No backfill is performed here: a historical delivery is linked only while a
-- requested transition supplies a canonical FK, a verified [OP:<uuid>] marker,
-- or one unambiguous same-company legacy commercial order relation.

DO $guard$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'mod_logistics'
      AND table_name = 'deliveries'
      AND column_name = 'production_order_id'
  ) THEN
    RAISE EXCEPTION
      'Móveis logistics gate requires mod_logistics.deliveries.production_order_id';
  END IF;
END;
$guard$;

CREATE OR REPLACE FUNCTION mod_supply.enforce_moveis_logistics_release()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, mod_supply, mod_production, mod_logistics
AS $function$
DECLARE
  v_moveis_company_id CONSTANT uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
  v_order mod_production.orders%ROWTYPE;
  v_plan mod_supply.order_fulfillment_plans%ROWTYPE;
  v_gate_requested boolean := false;
  v_previous_status text;
  v_marker_order_id uuid;
  v_legacy_order_count integer := 0;
  v_resolved_by text;
BEGIN
  -- Madeiras and every other company retain their current behavior.
  IF new.hub_company_id IS DISTINCT FROM v_moveis_company_id THEN
    RETURN new;
  END IF;

  IF tg_op = 'INSERT' THEN
    v_previous_status := NULL;
    v_gate_requested := new.scheduled_date IS NOT NULL
      OR new.status IN ('scheduled', 'separacao', 'carregado', 'in_transit', 'delivered');
  ELSE
    v_previous_status := old.status;
    v_gate_requested := (new.scheduled_date IS NOT NULL AND new.scheduled_date IS DISTINCT FROM old.scheduled_date)
      OR (new.status IS DISTINCT FROM old.status AND new.status IN ('scheduled', 'separacao', 'carregado', 'in_transit', 'delivered'));
  END IF;

  IF NOT v_gate_requested THEN
    RETURN new;
  END IF;

  -- Only the exact provenance marker emitted by the Móveis writer is accepted
  -- as a legacy relation. Bare UUIDs and generic "ID OP" notes remain display
  -- information only and cannot authorize a logistics transition.
  v_marker_order_id := NULLIF(
    substring(
      coalesce(new.notes, '')
      FROM '\[OP:([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})\]'
    ),
    ''
  )::uuid;

  IF new.production_order_id IS NOT NULL THEN
    SELECT *
      INTO v_order
      FROM mod_production.orders production_order
     WHERE production_order.id = new.production_order_id
       AND production_order.hub_company_id = new.hub_company_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION
        'Entrega MOVEIS possui pedido de producao inexistente ou de outra empresa; liberacao logistica bloqueada';
    END IF;

    IF v_marker_order_id IS NOT NULL AND v_marker_order_id IS DISTINCT FROM v_order.id THEN
      RAISE EXCEPTION
        'Entrega MOVEIS possui conflito entre pedido de producao e marcador de origem; liberacao logistica bloqueada';
    END IF;

    v_resolved_by := 'canonical';
  ELSIF v_marker_order_id IS NOT NULL THEN
    SELECT *
      INTO v_order
      FROM mod_production.orders production_order
     WHERE production_order.id = v_marker_order_id
       AND production_order.hub_company_id = new.hub_company_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION
        'Entrega MOVEIS possui marcador de pedido de producao invalido para esta empresa; liberacao logistica bloqueada';
    END IF;

    new.production_order_id := v_order.id;
    v_resolved_by := 'marker';
  ELSIF new.order_id IS NOT NULL THEN
    SELECT count(*)
      INTO v_legacy_order_count
      FROM mod_production.orders production_order
     WHERE production_order.order_id = new.order_id
       AND production_order.hub_company_id = new.hub_company_id;

    IF v_legacy_order_count <> 1 THEN
      RAISE EXCEPTION
        'Entrega MOVEIS sem pedido de producao univoco vinculado; liberacao logistica bloqueada';
    END IF;

    SELECT *
      INTO v_order
      FROM mod_production.orders production_order
     WHERE production_order.order_id = new.order_id
       AND production_order.hub_company_id = new.hub_company_id;

    new.production_order_id := v_order.id;
    v_resolved_by := 'legacy_order';
  ELSE
    RAISE EXCEPTION
      'Entrega MOVEIS sem pedido de producao vinculado; liberacao logistica bloqueada';
  END IF;

  SELECT *
    INTO v_plan
    FROM mod_supply.order_fulfillment_plans plan
   WHERE plan.production_order_id = v_order.id
     AND plan.hub_company_id = new.hub_company_id
     AND plan.deleted_at IS NULL
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pedido sem plano de atendimento ativado; logistica bloqueada';
  END IF;

  IF v_plan.status IN ('ready', 'released') THEN
    IF EXISTS (
      SELECT 1
      FROM mod_supply.order_fulfillment_requirements requirement
      WHERE requirement.plan_id = v_plan.id
        AND requirement.deleted_at IS NULL
        AND requirement.status <> 'cancelled'
        AND NOT (
          requirement.status = 'ready'
          AND requirement.quantity_ready >= requirement.quantity_required
          AND (requirement.requirement_type <> 'supplier_order' OR requirement.inspection_status = 'approved')
        )
    ) THEN
      RAISE EXCEPTION 'Plano divergente: ha itens sem recebimento/inspecao/prontidao';
    END IF;

    IF v_plan.status = 'ready' THEN
      UPDATE mod_supply.order_fulfillment_plans
         SET status = 'released'
       WHERE id = v_plan.id;
      v_plan.status := 'released';
    END IF;
  ELSIF v_plan.status = 'partially_released'
        AND v_plan.partial_delivery_authorized_at IS NOT NULL
        AND v_plan.partial_delivery_authorized_by IS NOT NULL
        AND NULLIF(btrim(v_plan.partial_delivery_reason), '') IS NOT NULL THEN
    NULL;
  ELSE
    RAISE EXCEPTION 'Pedido nao esta pronto e nao possui autorizacao administrativa de entrega parcial';
  END IF;

  IF new.status = 'delivered' THEN
    UPDATE mod_supply.order_stock_reservations reservation
       SET status = 'consumed',
           updated_at = now()
     WHERE reservation.plan_id = v_plan.id
       AND reservation.status = 'active';
  END IF;

  INSERT INTO mod_supply.order_fulfillment_events (
    hub_company_id, plan_id, event_type, previous_status, new_status, metadata
  ) VALUES (
    v_plan.hub_company_id,
    v_plan.id,
    'logistics_transition_authorized',
    v_previous_status,
    new.status,
    jsonb_build_object(
      'delivery_id', new.id,
      'partial_authorized', v_plan.status = 'partially_released',
      'scheduled_date', new.scheduled_date,
      'resolved_by', v_resolved_by
    )
  );

  RETURN new;
END;
$function$;

-- The automatic writer must reconcile only with canonical provenance. A raw
-- UUID found anywhere in notes is not proof that an existing delivery belongs
-- to an OS and must not be used to attach records.
CREATE OR REPLACE FUNCTION mod_production.create_delivery_after_order_completion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'mod_production', 'mod_logistics', 'mod_crm'
AS $function$
DECLARE
  v_moveis_company_id CONSTANT uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
  v_existing_delivery_id uuid;
  v_delivery_address text;
  v_customer_phone text;
  v_note_marker text;
BEGIN
  IF new.hub_company_id IS DISTINCT FROM v_moveis_company_id
     OR new.status <> 'finalizado'
     OR (old.status IS NOT NULL AND old.status = 'finalizado') THEN
    RETURN new;
  END IF;

  PERFORM pg_advisory_xact_lock(pg_catalog.hashtextextended(new.id::text, 0));
  v_note_marker := '[OP:' || new.id::text || ']';

  SELECT d.id
    INTO v_existing_delivery_id
    FROM mod_logistics.deliveries d
   WHERE d.hub_company_id = v_moveis_company_id
     AND (
       d.production_order_id = new.id
       OR position(v_note_marker IN coalesce(d.notes, '')) > 0
     )
   ORDER BY d.created_at ASC NULLS LAST, d.id
   LIMIT 1;

  IF v_existing_delivery_id IS NOT NULL THEN
    UPDATE mod_logistics.deliveries
       SET production_order_id = new.id
     WHERE id = v_existing_delivery_id
       AND production_order_id IS NULL;
    RETURN new;
  END IF;

  v_delivery_address := NULLIF(btrim(new.delivery_address), '');
  v_customer_phone := NULLIF(btrim(new.customer_phone), '');
  IF v_delivery_address IS NULL OR v_customer_phone IS NULL THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'Móveis: endereço e telefone confirmados são obrigatórios antes de finalizar a OS.',
      HINT = 'Corrija o cadastro do cliente e confirme novamente a qualidade.';
  END IF;

  INSERT INTO mod_logistics.deliveries (
    hub_company_id, hub_unit_id, production_order_id, order_id,
    customer_id, mod_customer_id, payment_terms,
    delivery_address, customer_phone, status, notes
  ) VALUES (
    new.hub_company_id, new.hub_unit_id, new.id, new.order_id,
    new.customer_id, new.mod_customer_id, new.payment_terms,
    v_delivery_address, v_customer_phone, 'pending',
    'ID OP: ' || new.id::text || ' ' || v_note_marker || ' Criado automaticamente ao finalizar a OS.'
  );

  RETURN new;
EXCEPTION
  WHEN unique_violation THEN
    RETURN new;
END;
$function$;
