-- P0 follow-up for the Móveis delivery hotfix.
-- Scope: Móveis quality approval and Móveis delivery provenance only.
-- Madeiras, finance and stock are not touched.

-- Preserve the marker recognized by legacy Móveis delivery consumers while
-- production_order_id remains the canonical relation for new deliveries.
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
    'ID OP: ' || NEW.id::text || ' ' || v_note_marker || ' Criado automaticamente ao finalizar a OS.'
  );

  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    RETURN NEW;
END;
$function$;

-- A NULL role/membership result is always denied. This is required because
-- the function is SECURITY DEFINER and therefore bypasses table RLS.
CREATE OR REPLACE FUNCTION public.approve_moveis_quality(
  p_order_id uuid,
  p_responsible_name text,
  p_checklist jsonb,
  p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'core', 'mod_production', 'mod_crm', 'mod_logistics'
AS $function$
DECLARE
  v_moveis_company_id constant uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
  v_production_order mod_production.orders%ROWTYPE;
  v_existing_delivery_id uuid;
  v_customer_address text;
  v_customer_phone text;
  v_note_marker text;
BEGIN
  IF auth.uid() IS NULL OR NOT COALESCE(
    public.get_current_user_role() = 'superadmin'
    OR EXISTS (
      SELECT 1
      FROM core.core_user_companies user_company
      WHERE user_company.user_id = auth.uid()
        AND user_company.company_id = v_moveis_company_id
    ),
    false
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Acesso negado à aprovação de qualidade desta empresa.',
      'message', 'Acesso negado à aprovação de qualidade desta empresa.',
      'delivery_id', NULL
    );
  END IF;

  v_note_marker := '[OP:' || p_order_id::text || ']';

  SELECT * INTO v_production_order
    FROM mod_production.orders
   WHERE id = p_order_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Ordem de produção não encontrada.', 'message', 'Ordem de produção não encontrada.', 'delivery_id', NULL);
  END IF;

  IF v_production_order.hub_company_id IS DISTINCT FROM v_moveis_company_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Fluxo restrito ao Barão dos Móveis.', 'message', 'Fluxo restrito ao Barão dos Móveis.', 'delivery_id', NULL);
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
    RETURN jsonb_build_object('success', false, 'error', 'Endereço e telefone completos do cliente são obrigatórios antes de aprovar a qualidade.', 'message', 'Endereço e telefone completos do cliente são obrigatórios antes de aprovar a qualidade.', 'delivery_id', NULL);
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

  SELECT d.id INTO v_existing_delivery_id
    FROM mod_logistics.deliveries d
   WHERE d.hub_company_id = v_moveis_company_id
     AND (d.production_order_id = p_order_id OR position(v_note_marker IN coalesce(d.notes, '')) > 0)
   ORDER BY d.created_at ASC NULLS LAST, d.id
   LIMIT 1;

  IF v_existing_delivery_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'A qualidade foi registrada, mas a entrega não foi criada. Reabra a OS e acione o suporte.', 'message', 'A qualidade foi registrada, mas a entrega não foi criada. Reabra a OS e acione o suporte.', 'delivery_id', NULL);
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

