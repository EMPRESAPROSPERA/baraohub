-- One-time, Móveis-only grandfathering for deliveries that were already in
-- progress before the canonical production-order gate was introduced.
--
-- This is deliberately an allowlist, not a backfill: it never invents an OS,
-- never relaxes the rule for future deliveries, and never consumes stock or
-- fulfillment-plan reservations for historical records.

CREATE TABLE IF NOT EXISTS mod_supply.moveis_legacy_delivery_release_overrides (
  delivery_id uuid PRIMARY KEY REFERENCES mod_logistics.deliveries(id) ON DELETE RESTRICT,
  hub_company_id uuid NOT NULL,
  initial_status text NOT NULL CHECK (initial_status IN ('scheduled', 'separacao')),
  reason text NOT NULL,
  authorized_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz NULL
);

ALTER TABLE mod_supply.moveis_legacy_delivery_release_overrides ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE mod_supply.moveis_legacy_delivery_release_overrides FROM PUBLIC;
REVOKE ALL ON TABLE mod_supply.moveis_legacy_delivery_release_overrides FROM anon, authenticated;

DO $override_seed$
DECLARE
  v_moveis_company_id CONSTANT uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
  v_expected_count integer := 4;
  v_matched_count integer;
BEGIN
  PERFORM pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'moveis_legacy_delivery_release_override_20260725', 0
  ));

  WITH expected(delivery_id, initial_status) AS (
    VALUES
      ('3f3c3790-b395-409a-810b-dbe2b4107a76'::uuid, 'separacao'::text),
      ('c8b3644b-868f-4e20-a7dc-51590e349c02'::uuid, 'scheduled'::text),
      ('f327a3ad-a56e-478e-9049-bf7ee55e564e'::uuid, 'scheduled'::text),
      ('8ea52a42-4c5e-406f-a446-ada92c789f07'::uuid, 'scheduled'::text)
  )
  SELECT count(*)
    INTO v_matched_count
    FROM expected e
    JOIN mod_logistics.deliveries d ON d.id = e.delivery_id
   WHERE d.hub_company_id = v_moveis_company_id
     AND d.production_order_id IS NULL
     AND d.status = e.initial_status;

  IF v_matched_count <> v_expected_count THEN
    RAISE EXCEPTION
      'Móveis legacy release preflight failed: expected % unchanged in-progress deliveries, found %',
      v_expected_count,
      v_matched_count;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM mod_supply.moveis_legacy_delivery_release_overrides o
    WHERE o.delivery_id IN (
      '3f3c3790-b395-409a-810b-dbe2b4107a76'::uuid,
      'c8b3644b-868f-4e20-a7dc-51590e349c02'::uuid,
      'f327a3ad-a56e-478e-9049-bf7ee55e564e'::uuid,
      '8ea52a42-4c5e-406f-a446-ada92c789f07'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'Móveis legacy release preflight failed: override already exists';
  END IF;

  INSERT INTO mod_supply.moveis_legacy_delivery_release_overrides (
    delivery_id, hub_company_id, initial_status, reason
  ) VALUES
    ('3f3c3790-b395-409a-810b-dbe2b4107a76'::uuid, v_moveis_company_id, 'separacao', 'Grandfathered in-progress legacy delivery approved by owner on 2026-07-25'),
    ('c8b3644b-868f-4e20-a7dc-51590e349c02'::uuid, v_moveis_company_id, 'scheduled', 'Grandfathered in-progress legacy delivery approved by owner on 2026-07-25'),
    ('f327a3ad-a56e-478e-9049-bf7ee55e564e'::uuid, v_moveis_company_id, 'scheduled', 'Grandfathered in-progress legacy delivery approved by owner on 2026-07-25'),
    ('8ea52a42-4c5e-406f-a446-ada92c789f07'::uuid, v_moveis_company_id, 'scheduled', 'Grandfathered in-progress legacy delivery approved by owner on 2026-07-25');
END;
$override_seed$;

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
  v_legacy_override mod_supply.moveis_legacy_delivery_release_overrides%ROWTYPE;
  v_gate_requested boolean := false;
  v_previous_status text;
  v_marker_order_id uuid;
  v_legacy_order_count integer := 0;
  v_resolved_by text;
  v_old_status_rank integer;
  v_new_status_rank integer;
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

  -- Four pre-existing, owner-approved Móveis deliveries may only move forward
  -- to completion. They are never assigned an inferred OS and cannot affect
  -- fulfillment plans or reservations.
  SELECT *
    INTO v_legacy_override
    FROM mod_supply.moveis_legacy_delivery_release_overrides o
   WHERE o.delivery_id = new.id
     AND o.hub_company_id = new.hub_company_id
     AND o.completed_at IS NULL
   FOR UPDATE;

  IF FOUND THEN
    IF tg_op <> 'UPDATE'
       OR new.production_order_id IS NOT NULL
       OR new.scheduled_date IS DISTINCT FROM old.scheduled_date
       OR (to_jsonb(new) - 'status' - 'updated_at') IS DISTINCT FROM (to_jsonb(old) - 'status' - 'updated_at') THEN
      RAISE EXCEPTION
        'Entrega Móveis legada liberada aceita somente avanço de status; edite outros dados separadamente';
    END IF;

    v_old_status_rank := CASE old.status
      WHEN 'scheduled' THEN 1
      WHEN 'separacao' THEN 2
      WHEN 'carregado' THEN 3
      WHEN 'in_transit' THEN 4
      WHEN 'delivered' THEN 5
      ELSE 0
    END;
    v_new_status_rank := CASE new.status
      WHEN 'scheduled' THEN 1
      WHEN 'separacao' THEN 2
      WHEN 'carregado' THEN 3
      WHEN 'in_transit' THEN 4
      WHEN 'delivered' THEN 5
      ELSE 0
    END;

    IF v_new_status_rank <= v_old_status_rank THEN
      RAISE EXCEPTION
        'Entrega Móveis legada liberada aceita somente avanço de status';
    END IF;

    IF new.status = 'delivered' THEN
      UPDATE mod_supply.moveis_legacy_delivery_release_overrides
         SET completed_at = now()
       WHERE delivery_id = new.id;
    END IF;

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
    SELECT * INTO v_order
      FROM mod_production.orders production_order
     WHERE production_order.id = new.production_order_id
       AND production_order.hub_company_id = new.hub_company_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Entrega MOVEIS possui pedido de producao inexistente ou de outra empresa; liberacao logistica bloqueada';
    END IF;
    IF v_marker_order_id IS NOT NULL AND v_marker_order_id IS DISTINCT FROM v_order.id THEN
      RAISE EXCEPTION 'Entrega MOVEIS possui conflito entre pedido de producao e marcador de origem; liberacao logistica bloqueada';
    END IF;
    v_resolved_by := 'canonical';
  ELSIF v_marker_order_id IS NOT NULL THEN
    SELECT * INTO v_order
      FROM mod_production.orders production_order
     WHERE production_order.id = v_marker_order_id
       AND production_order.hub_company_id = new.hub_company_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Entrega MOVEIS possui marcador de pedido de producao invalido para esta empresa; liberacao logistica bloqueada';
    END IF;
    new.production_order_id := v_order.id;
    v_resolved_by := 'marker';
  ELSIF new.order_id IS NOT NULL THEN
    SELECT count(*) INTO v_legacy_order_count
      FROM mod_production.orders production_order
     WHERE production_order.order_id = new.order_id
       AND production_order.hub_company_id = new.hub_company_id;
    IF v_legacy_order_count <> 1 THEN
      RAISE EXCEPTION 'Entrega MOVEIS sem pedido de producao univoco vinculado; liberacao logistica bloqueada';
    END IF;
    SELECT * INTO v_order
      FROM mod_production.orders production_order
     WHERE production_order.order_id = new.order_id
       AND production_order.hub_company_id = new.hub_company_id;
    new.production_order_id := v_order.id;
    v_resolved_by := 'legacy_order';
  ELSE
    RAISE EXCEPTION 'Entrega MOVEIS sem pedido de producao vinculado; liberacao logistica bloqueada';
  END IF;

  SELECT * INTO v_plan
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
      SELECT 1 FROM mod_supply.order_fulfillment_requirements requirement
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
      UPDATE mod_supply.order_fulfillment_plans SET status = 'released' WHERE id = v_plan.id;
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
    UPDATE mod_supply.order_stock_reservations
       SET status = 'consumed', updated_at = now()
     WHERE plan_id = v_plan.id AND status = 'active';
  END IF;

  INSERT INTO mod_supply.order_fulfillment_events (
    hub_company_id, plan_id, event_type, previous_status, new_status, metadata
  ) VALUES (
    v_plan.hub_company_id, v_plan.id, 'logistics_transition_authorized',
    v_previous_status, new.status,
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
