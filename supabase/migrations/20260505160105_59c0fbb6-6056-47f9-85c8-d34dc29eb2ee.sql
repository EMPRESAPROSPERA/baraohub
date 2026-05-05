-- 1) Tabela de itens da OS
CREATE TABLE IF NOT EXISTS mod_production.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  production_order_id uuid NOT NULL REFERENCES mod_production.orders(id) ON DELETE CASCADE,
  hub_company_id uuid NOT NULL,
  product_name text NOT NULL,
  product_sku text,
  quantity numeric NOT NULL DEFAULT 1,
  unit_price numeric,
  description text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mod_production_order_items_order ON mod_production.order_items(production_order_id);
CREATE INDEX IF NOT EXISTS idx_mod_production_order_items_company ON mod_production.order_items(hub_company_id);

ALTER TABLE mod_production.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS order_items_company_isolation ON mod_production.order_items;
CREATE POLICY order_items_company_isolation ON mod_production.order_items
  FOR ALL TO authenticated
  USING (
    hub_company_id IN (SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM core.profiles WHERE user_id = auth.uid() AND role IN ('superadmin','admin'))
  )
  WITH CHECK (
    hub_company_id IN (SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM core.profiles WHERE user_id = auth.uid() AND role IN ('superadmin','admin'))
  );

-- 2) Colunas novas em order_steps
ALTER TABLE mod_production.order_steps
  ADD COLUMN IF NOT EXISTS order_item_id uuid REFERENCES mod_production.order_items(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS assigned_to uuid;

CREATE INDEX IF NOT EXISTS idx_mod_production_order_steps_item ON mod_production.order_steps(order_item_id);
CREATE INDEX IF NOT EXISTS idx_mod_production_order_steps_assigned ON mod_production.order_steps(assigned_to);

-- 3) View pública para o frontend
CREATE OR REPLACE VIEW public.vw_mod_production_order_items AS
SELECT id, production_order_id, hub_company_id, product_name, product_sku,
       quantity, unit_price, description, notes, created_at, updated_at
FROM mod_production.order_items;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_production_order_items TO authenticated;

CREATE OR REPLACE RULE vw_mod_production_order_items_insert AS
  ON INSERT TO public.vw_mod_production_order_items
  DO INSTEAD INSERT INTO mod_production.order_items
    (id, production_order_id, hub_company_id, product_name, product_sku, quantity, unit_price, description, notes)
    VALUES (
      COALESCE(NEW.id, gen_random_uuid()),
      NEW.production_order_id, NEW.hub_company_id, NEW.product_name, NEW.product_sku,
      COALESCE(NEW.quantity,1), NEW.unit_price, NEW.description, NEW.notes
    )
    RETURNING id, production_order_id, hub_company_id, product_name, product_sku,
              quantity, unit_price, description, notes, created_at, updated_at;

CREATE OR REPLACE RULE vw_mod_production_order_items_update AS
  ON UPDATE TO public.vw_mod_production_order_items
  DO INSTEAD UPDATE mod_production.order_items
    SET product_name = NEW.product_name,
        product_sku = NEW.product_sku,
        quantity = NEW.quantity,
        unit_price = NEW.unit_price,
        description = NEW.description,
        notes = NEW.notes,
        updated_at = now()
    WHERE id = OLD.id
    RETURNING id, production_order_id, hub_company_id, product_name, product_sku,
              quantity, unit_price, description, notes, created_at, updated_at;

CREATE OR REPLACE RULE vw_mod_production_order_items_delete AS
  ON DELETE TO public.vw_mod_production_order_items
  DO INSTEAD DELETE FROM mod_production.order_items WHERE id = OLD.id
  RETURNING id, production_order_id, hub_company_id, product_name, product_sku,
            quantity, unit_price, description, notes, created_at, updated_at;

-- 4) Refresh da view de order_steps para expor os novos campos
DROP VIEW IF EXISTS public.vw_mod_production_order_steps CASCADE;
CREATE VIEW public.vw_mod_production_order_steps AS
SELECT id, production_order_id, order_item_id, step_name, step_description,
       vendor_observation, executor_observation, is_completed, completed_at,
       completed_by, assigned_to, step_order, hub_company_id, created_at, updated_at
FROM mod_production.order_steps;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_production_order_steps TO authenticated;

CREATE OR REPLACE RULE vw_mod_production_order_steps_insert AS
  ON INSERT TO public.vw_mod_production_order_steps
  DO INSTEAD INSERT INTO mod_production.order_steps
    (id, production_order_id, order_item_id, step_name, step_description,
     vendor_observation, executor_observation, is_completed, completed_at,
     completed_by, assigned_to, step_order, hub_company_id)
    VALUES (
      COALESCE(NEW.id, gen_random_uuid()),
      NEW.production_order_id, NEW.order_item_id, NEW.step_name, NEW.step_description,
      NEW.vendor_observation, NEW.executor_observation, COALESCE(NEW.is_completed,false),
      NEW.completed_at, NEW.completed_by, NEW.assigned_to,
      COALESCE(NEW.step_order,0), NEW.hub_company_id
    )
    RETURNING id, production_order_id, order_item_id, step_name, step_description,
              vendor_observation, executor_observation, is_completed, completed_at,
              completed_by, assigned_to, step_order, hub_company_id, created_at, updated_at;

CREATE OR REPLACE RULE vw_mod_production_order_steps_update AS
  ON UPDATE TO public.vw_mod_production_order_steps
  DO INSTEAD UPDATE mod_production.order_steps
    SET step_name = NEW.step_name,
        step_description = NEW.step_description,
        vendor_observation = NEW.vendor_observation,
        executor_observation = NEW.executor_observation,
        is_completed = NEW.is_completed,
        completed_at = NEW.completed_at,
        completed_by = NEW.completed_by,
        assigned_to = NEW.assigned_to,
        step_order = NEW.step_order,
        order_item_id = NEW.order_item_id,
        updated_at = now()
    WHERE id = OLD.id
    RETURNING id, production_order_id, order_item_id, step_name, step_description,
              vendor_observation, executor_observation, is_completed, completed_at,
              completed_by, assigned_to, step_order, hub_company_id, created_at, updated_at;

CREATE OR REPLACE RULE vw_mod_production_order_steps_delete AS
  ON DELETE TO public.vw_mod_production_order_steps
  DO INSTEAD DELETE FROM mod_production.order_steps WHERE id = OLD.id
  RETURNING id, production_order_id, order_item_id, step_name, step_description,
            vendor_observation, executor_observation, is_completed, completed_at,
            completed_by, assigned_to, step_order, hub_company_id, created_at, updated_at;

-- 5) RPC v2: 1 OS única por orçamento + order_items
CREATE OR REPLACE FUNCTION public.generate_production_order_v2_from_quote(p_quote_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'mod_crm', 'mod_production', 'mod_finance'
AS $function$
DECLARE
  v_quote RECORD;
  v_item RECORD;
  v_marker text;
  v_order_id uuid;
  v_existing_order_id uuid;
  -- bloco financeiro
  v_term_name text;
  v_days int[];
  v_parts int;
  v_idx int;
  v_parcel_amount numeric;
  v_running numeric := 0;
  v_chart_id uuid;
  v_chart_code text;
  v_fin_existing integer;
  v_term_lower text;
BEGIN
  SELECT * INTO v_quote FROM mod_crm.mod_crm_quotes WHERE id = p_quote_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Quote % not found', p_quote_id;
  END IF;

  v_marker := '[CRM_QUOTE_V2:' || p_quote_id::text || ']';

  -- Idempotência: se já existe uma OS v2 para esse quote, devolve.
  SELECT id INTO v_existing_order_id
  FROM mod_production.orders
  WHERE issue_notes LIKE '%' || v_marker || '%'
  LIMIT 1;

  IF v_existing_order_id IS NOT NULL THEN
    v_order_id := v_existing_order_id;
  ELSE
    INSERT INTO mod_production.orders (
      hub_company_id, product_name, quantity, status, issue_notes, created_at, updated_at
    ) VALUES (
      v_quote.hub_company_id,
      'Pedido ' || COALESCE(v_quote.quote_number, p_quote_id::text),
      1,
      'pending',
      v_marker,
      now(),
      now()
    )
    RETURNING id INTO v_order_id;

    -- Insere os itens
    FOR v_item IN
      SELECT
        COALESCE(NULLIF(product_name, ''), product_sku, 'Item') AS product_name,
        product_sku,
        quantity,
        unit_price,
        description
      FROM mod_crm.mod_crm_quote_items
      WHERE quote_id = p_quote_id
    LOOP
      INSERT INTO mod_production.order_items (
        production_order_id, hub_company_id, product_name, product_sku,
        quantity, unit_price, description
      ) VALUES (
        v_order_id, v_quote.hub_company_id, v_item.product_name, v_item.product_sku,
        COALESCE(v_item.quantity, 1), v_item.unit_price, v_item.description::text
      );
    END LOOP;
  END IF;

  -- Bloco financeiro (mantido idêntico ao v1 — idempotência por source_ref)
  SELECT count(*) INTO v_fin_existing
  FROM mod_finance.cash_entries
  WHERE source_ref LIKE 'CRM_QUOTE:' || p_quote_id::text || ':%';

  IF v_fin_existing = 0 AND COALESCE(v_quote.amount_total, 0) > 0 THEN
    v_term_name := NULL;
    IF v_quote.payment_terms IS NOT NULL AND v_quote.payment_terms <> '' THEN
      BEGIN
        SELECT name INTO v_term_name FROM mod_finance.payment_terms WHERE id = v_quote.payment_terms::uuid;
      EXCEPTION WHEN others THEN
        v_term_name := v_quote.payment_terms;
      END;
      IF v_term_name IS NULL THEN v_term_name := v_quote.payment_terms; END IF;
    END IF;

    v_term_lower := lower(COALESCE(v_term_name, ''));

    SELECT array_agg(x::int ORDER BY ord) INTO v_days
    FROM (
      SELECT (m[1])::int AS x, ord
      FROM regexp_matches(COALESCE(v_term_name, ''), '(\d+)', 'g') WITH ORDINALITY AS t(m, ord)
    ) s WHERE x > 0;

    IF v_term_lower ~ '(vista|pix|dinheiro|d[ée]bito|cash)' THEN v_days := NULL; END IF;
    v_parts := COALESCE(array_length(v_days, 1), 0);
    IF v_parts = 0 THEN v_parts := 1; v_days := ARRAY[0]; END IF;

    IF v_parts = 1 AND v_days[1] = 0 THEN v_chart_code := '3.1.001'; ELSE v_chart_code := '3.1.002'; END IF;

    SELECT id INTO v_chart_id FROM mod_finance.chart_of_accounts
    WHERE code = v_chart_code AND (hub_company_id = v_quote.hub_company_id OR hub_company_id IS NULL)
    ORDER BY (hub_company_id = v_quote.hub_company_id) DESC NULLS LAST LIMIT 1;

    v_parcel_amount := round(v_quote.amount_total / v_parts, 2);
    v_running := 0;

    FOR v_idx IN 1 .. v_parts LOOP
      DECLARE v_amt numeric;
      BEGIN
        IF v_idx = v_parts THEN v_amt := round(v_quote.amount_total - v_running, 2);
        ELSE v_amt := v_parcel_amount; v_running := v_running + v_amt; END IF;

        INSERT INTO mod_finance.cash_entries (
          type, account, amount, date, status, hub_company_id,
          chart_account_id, source_ref, description, created_at
        ) VALUES (
          'income', 'A receber', v_amt, current_date + (v_days[v_idx] || ' days')::interval,
          'pending', v_quote.hub_company_id, v_chart_id,
          'CRM_QUOTE:' || p_quote_id::text || ':' || v_idx::text,
          'Parcela ' || v_idx || '/' || v_parts || ' do pedido', now()
        );
      END;
    END LOOP;
  END IF;

  RETURN v_order_id;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.generate_production_order_v2_from_quote(uuid) TO authenticated;