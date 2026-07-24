-- Emergency integrity repair — Barão dos Móveis only.
--
-- This migration deliberately does NOT alter Madeiras business rules, finance,
-- stock, existing customer records, or historical deliveries.  It resolves the
-- Móveis production → delivery race by making the Móveis production trigger the
-- only automatic delivery writer and by storing the production-order provenance.
--
-- Operational rule after this migration:
--   quote/customer confirmed contact -> mod_production.orders snapshot
--   approved Móveis OS -> exactly one delivery linked by production_order_id
--
-- Historical records are not backfilled here because the original confirmed
-- delivery address cannot be inferred safely from a mutable customer record.

BEGIN;

ALTER TABLE mod_production.orders
  ADD COLUMN IF NOT EXISTS delivery_address text,
  ADD COLUMN IF NOT EXISTS customer_phone text;

ALTER TABLE mod_logistics.deliveries
  ADD COLUMN IF NOT EXISTS production_order_id uuid;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'deliveries_production_order_id_fkey'
      AND conrelid = 'mod_logistics.deliveries'::regclass
  ) THEN
    ALTER TABLE mod_logistics.deliveries
      ADD CONSTRAINT deliveries_production_order_id_fkey
      FOREIGN KEY (production_order_id)
      REFERENCES mod_production.orders(id)
      ON DELETE SET NULL
      NOT VALID;
  END IF;
END;
$migration$;

-- The partial index is strictly scoped to Móveis. Existing deliveries have no
-- production_order_id, so this adds protection for new writes without rewriting
-- or deleting historical records.
CREATE UNIQUE INDEX IF NOT EXISTS ux_deliveries_moveis_production_order
  ON mod_logistics.deliveries (production_order_id)
  WHERE hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
    AND production_order_id IS NOT NULL;

-- Persist a contact snapshot only for Móveis and only when a snapshot is empty.
-- The tenant predicate prevents a customer record from another company from ever
-- becoming the source of a Móveis delivery contact.
CREATE OR REPLACE FUNCTION mod_production.snapshot_moveis_delivery_contact()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'mod_production', 'mod_crm'
AS $function$
DECLARE
  v_moveis_company_id constant uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
  v_address text;
  v_phone text;
BEGIN
  IF NEW.hub_company_id IS DISTINCT FROM v_moveis_company_id THEN
    RETURN NEW;
  END IF;

  IF NULLIF(btrim(COALESCE(NEW.delivery_address, '')), '') IS NOT NULL
     AND NULLIF(btrim(COALESCE(NEW.customer_phone, '')), '') IS NOT NULL THEN
    RETURN NEW;
  END IF;

  SELECT
    COALESCE(
      NULLIF(btrim(c.address), ''),
      NULLIF(btrim(concat_ws(', ', c.street_name, c.number, c.neighborhood, c.city, c.state)), '')
    ),
    NULLIF(btrim(c.phone), '')
  INTO v_address, v_phone
  FROM mod_crm.customers c
  WHERE c.id = COALESCE(NEW.mod_customer_id, NEW.customer_id)
    AND c.hub_company_id = NEW.hub_company_id
  LIMIT 1;

  NEW.delivery_address := COALESCE(NULLIF(btrim(NEW.delivery_address), ''), v_address);
  NEW.customer_phone := COALESCE(NULLIF(btrim(NEW.customer_phone), ''), v_phone);
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS tr_snapshot_moveis_delivery_contact ON mod_production.orders;
CREATE TRIGGER tr_snapshot_moveis_delivery_contact
  BEFORE INSERT OR UPDATE OF customer_id, mod_customer_id
  ON mod_production.orders
  FOR EACH ROW
  EXECUTE FUNCTION mod_production.snapshot_moveis_delivery_contact();

-- Shared legacy trigger: Madeiras keeps its existing behavior. Móveis exits
-- before its legacy writer so the Móveis-specific writer below is the sole
-- automatic delivery creator for that company.
CREATE OR REPLACE FUNCTION public.fn_create_delivery_from_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
    v_moveis_company_id constant uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
    v_customer_address text;
    v_delivery_exists boolean;
BEGIN
    IF NEW.hub_company_id = v_moveis_company_id THEN
        RETURN NEW;
    END IF;

    -- Existing Madeiras behavior below is intentionally unchanged.
    IF (NEW.status = 'finalizado' AND (OLD.status IS NULL OR OLD.status != 'finalizado')) THEN
        IF NEW.order_id IS NULL THEN
            RETURN NEW;
        END IF;

        SELECT EXISTS (
            SELECT 1 FROM mod_logistics.deliveries
            WHERE order_id = NEW.order_id
        ) INTO v_delivery_exists;

        IF v_delivery_exists THEN
            RETURN NEW;
        END IF;

        SELECT COALESCE(address, trim(concat_ws(', ', street_name, number, neighborhood, city, state)))
          INTO v_customer_address
          FROM mod_crm.customers
         WHERE id = NEW.customer_id;

        IF v_customer_address IS NULL OR v_customer_address = '' THEN
            v_customer_address := 'Endereço não informado no cadastro do cliente';
        END IF;

        INSERT INTO mod_logistics.deliveries (
            hub_company_id, hub_unit_id, order_id, customer_id,
            delivery_address, status, notes, created_at, updated_at
        ) VALUES (
            NEW.hub_company_id, NEW.hub_unit_id, NEW.order_id, NEW.customer_id,
            v_customer_address, 'pendente',
            'Criado automaticamente via trigger de finalização da OS: ' || NEW.id,
            now(), now()
        );
    END IF;
    RETURN NEW;
END;
$function$;

-- Sole automatic Móveis writer. The transaction lock and partial unique index
-- make retry/double-click safe even when the commercial order_id is null.
CREATE OR REPLACE FUNCTION mod_production.create_delivery_after_order_completion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'mod_production', 'mod_logistics', 'mod_crm'
AS $function$
DECLARE
  v_moveis_company_id constant uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
  v_existing_delivery_id uuid;
  v_delivery_address text;
  v_customer_phone text;
  v_note_marker text;
BEGIN
  IF NEW.hub_company_id IS DISTINCT FROM v_moveis_company_id
     OR NEW.status <> 'finalizado'
     OR (OLD.status IS NOT NULL AND OLD.status = 'finalizado') THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(pg_catalog.hashtextextended(NEW.id::text, 0));
  v_note_marker := '[OP:' || NEW.id::text || ']';

  SELECT d.id
    INTO v_existing_delivery_id
    FROM mod_logistics.deliveries d
   WHERE d.hub_company_id = v_moveis_company_id
     AND (
       d.production_order_id = NEW.id
       OR position(v_note_marker IN coalesce(d.notes, '')) > 0
       OR position(NEW.id::text IN coalesce(d.notes, '')) > 0
     )
   ORDER BY d.created_at ASC NULLS LAST, d.id
   LIMIT 1;

  IF v_existing_delivery_id IS NOT NULL THEN
    UPDATE mod_logistics.deliveries
       SET production_order_id = NEW.id
     WHERE id = v_existing_delivery_id
       AND production_order_id IS NULL;
    RETURN NEW;
  END IF;

  v_delivery_address := NULLIF(btrim(NEW.delivery_address), '');
  v_customer_phone := NULLIF(btrim(NEW.customer_phone), '');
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
    NEW.hub_company_id, NEW.hub_unit_id, NEW.id, NEW.order_id,
    NEW.customer_id, NEW.mod_customer_id, NEW.payment_terms,
    v_delivery_address, v_customer_phone, 'pending',
    v_note_marker || ' Criado automaticamente ao finalizar a OS.'
  );

  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    -- The unique partial index is the final race guard. The delivery already
    -- exists for this OS, so the status transition remains idempotent.
    RETURN NEW;
END;
$function$;

-- The RPC remains responsible for quality approval, but not for a second
-- delivery insert. Its status transition invokes the sole writer above.
CREATE OR REPLACE FUNCTION public.approve_moveis_quality(
  p_order_id uuid,
  p_responsible_name text,
  p_checklist jsonb,
  p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'mod_production', 'mod_crm', 'mod_logistics'
AS $function$
DECLARE
  v_moveis_company_id constant uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
  v_production_order mod_production.orders%ROWTYPE;
  v_existing_delivery_id uuid;
  v_customer_address text;
  v_customer_phone text;
  v_note_marker text;
BEGIN
  v_note_marker := '[OP:' || p_order_id::text || ']';

  SELECT *
    INTO v_production_order
    FROM mod_production.orders
   WHERE id = p_order_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Ordem de produção não encontrada.',
      'message', 'Ordem de produção não encontrada.',
      'delivery_id', NULL
    );
  END IF;

  IF v_production_order.hub_company_id IS DISTINCT FROM v_moveis_company_id THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Fluxo restrito ao Barão dos Móveis.',
      'message', 'Fluxo restrito ao Barão dos Móveis.',
      'delivery_id', NULL
    );
  END IF;

  v_customer_address := NULLIF(btrim(v_production_order.delivery_address), '');
  v_customer_phone := NULLIF(btrim(v_production_order.customer_phone), '');

  IF v_customer_address IS NULL OR v_customer_phone IS NULL THEN
    SELECT
      COALESCE(NULLIF(btrim(c.address), ''), NULLIF(btrim(concat_ws(', ', c.street_name, c.number, c.neighborhood, c.city, c.state)), '')),
      NULLIF(btrim(c.phone), '')
    INTO v_customer_address, v_customer_phone
    FROM mod_crm.customers c
    WHERE c.id = COALESCE(v_production_order.mod_customer_id, v_production_order.customer_id)
      AND c.hub_company_id = v_moveis_company_id
    LIMIT 1;
  END IF;

  IF v_customer_address IS NULL OR v_customer_phone IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Endereço e telefone completos do cliente são obrigatórios antes de aprovar a qualidade.',
      'message', 'Endereço e telefone completos do cliente são obrigatórios antes de aprovar a qualidade.',
      'delivery_id', NULL
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM mod_production.quality_control
     WHERE production_order_id = p_order_id
       AND hub_company_id = v_moveis_company_id
       AND status = 'approve'
  ) THEN
    INSERT INTO mod_production.quality_control (
      production_order_id, hub_company_id, status, inspection_notes,
      checklist_data, inspected_at
    ) VALUES (
      p_order_id, v_moveis_company_id, 'approve', p_note,
      coalesce(p_checklist, '{}'::jsonb) || jsonb_build_object('responsible_name', p_responsible_name),
      now()
    );
  END IF;

  UPDATE mod_production.orders
     SET delivery_address = v_customer_address,
         customer_phone = v_customer_phone,
         status = 'finalizado',
         updated_at = now()
   WHERE id = p_order_id
     AND hub_company_id = v_moveis_company_id;

  UPDATE mod_production.order_items
     SET status = 'concluido', updated_at = now()
   WHERE production_order_id = p_order_id
     AND hub_company_id = v_moveis_company_id
     AND status <> 'cancelado';

  SELECT d.id
    INTO v_existing_delivery_id
    FROM mod_logistics.deliveries d
   WHERE d.hub_company_id = v_moveis_company_id
     AND (d.production_order_id = p_order_id OR position(v_note_marker IN coalesce(d.notes, '')) > 0)
   ORDER BY d.created_at ASC NULLS LAST, d.id
   LIMIT 1;

  IF v_existing_delivery_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'A qualidade foi registrada, mas a entrega não foi criada. Reabra a OS e acione o suporte.',
      'message', 'A qualidade foi registrada, mas a entrega não foi criada. Reabra a OS e acione o suporte.',
      'delivery_id', NULL
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'error', NULL,
    'message', 'Qualidade aprovada e entrega criada com os dados confirmados do cliente.',
    'delivery_id', v_existing_delivery_id,
    'commercial_order_id', v_production_order.order_id
  );
END;
$function$;

COMMIT;
