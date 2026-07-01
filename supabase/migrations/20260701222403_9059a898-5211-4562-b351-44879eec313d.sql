
CREATE SCHEMA IF NOT EXISTS mod_group_goals;

DO $$ BEGIN
  CREATE TYPE mod_group_goals.entry_source AS ENUM ('quote_won', 'cash_entry', 'manual');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS mod_group_goals.missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year_month date NOT NULL UNIQUE,
  target_madeiras numeric(14,2) NOT NULL DEFAULT 350000,
  target_moveis numeric(14,2) NOT NULL DEFAULT 200000,
  target_total numeric(14,2) GENERATED ALWAYS AS (target_madeiras + target_moveis) STORED,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mod_group_goals.entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id uuid NOT NULL,
  year_month date NOT NULL,
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  source mod_group_goals.entry_source NOT NULL,
  source_ref text NOT NULL,
  description text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ux_entries_company_source_ref UNIQUE (hub_company_id, source_ref)
);

CREATE INDEX IF NOT EXISTS ix_entries_company_month
  ON mod_group_goals.entries(hub_company_id, year_month);

CREATE OR REPLACE FUNCTION mod_group_goals.ensure_current_mission()
RETURNS date LANGUAGE plpgsql SECURITY DEFINER
SET search_path = mod_group_goals, public AS $$
DECLARE ym date := date_trunc('month', CURRENT_DATE)::date;
BEGIN
  INSERT INTO mod_group_goals.missions(year_month) VALUES (ym)
  ON CONFLICT (year_month) DO NOTHING;
  RETURN ym;
END $$;

CREATE OR REPLACE FUNCTION mod_group_goals.fn_quote_won_to_entry()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = mod_group_goals, mod_crm, public AS $$
DECLARE v_amount numeric(14,2); v_ym date;
BEGIN
  IF NEW.status <> 'won' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'won' THEN RETURN NEW; END IF;
  IF NEW.hub_company_id NOT IN (
    'f7e8d9c0-1234-5678-9abc-def012345678'::uuid,
    'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  ) THEN RETURN NEW; END IF;
  v_amount := COALESCE(NEW.amount_net, NEW.amount_total, 0);
  IF v_amount <= 0 THEN RETURN NEW; END IF;
  v_ym := date_trunc('month', COALESCE(NEW.converted_at, NEW.updated_at, now()))::date;
  INSERT INTO mod_group_goals.missions(year_month) VALUES (v_ym)
    ON CONFLICT (year_month) DO NOTHING;
  INSERT INTO mod_group_goals.entries(
    hub_company_id, year_month, entry_date, amount, source, source_ref, description
  ) VALUES (
    NEW.hub_company_id, v_ym,
    COALESCE(NEW.converted_at::date, CURRENT_DATE),
    v_amount, 'quote_won', 'quote:'||NEW.id::text,
    'Orçamento ' || COALESCE(NEW.quote_number, NEW.id::text)
  ) ON CONFLICT (hub_company_id, source_ref) DO NOTHING;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_group_goal_from_quote_won ON mod_crm.mod_crm_quotes;
CREATE TRIGGER trg_group_goal_from_quote_won
AFTER INSERT OR UPDATE OF status ON mod_crm.mod_crm_quotes
FOR EACH ROW EXECUTE FUNCTION mod_group_goals.fn_quote_won_to_entry();

CREATE OR REPLACE FUNCTION mod_group_goals.fn_cash_to_entry()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = mod_group_goals, mod_finance, public AS $$
DECLARE v_ref text; v_ym date;
BEGIN
  IF NEW.type <> 'receita' THEN RETURN NEW; END IF;
  IF NEW.status NOT IN ('pago','conciliado') THEN RETURN NEW; END IF;
  IF NEW.hub_company_id NOT IN (
    'f7e8d9c0-1234-5678-9abc-def012345678'::uuid,
    'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  ) THEN RETURN NEW; END IF;
  IF COALESCE(NEW.amount, 0) <= 0 THEN RETURN NEW; END IF;
  IF NEW.source_ref IS NOT NULL AND NEW.source_ref LIKE 'quote:%' THEN
    v_ref := NEW.source_ref;
  ELSE
    v_ref := 'cash:'||NEW.id::text;
  END IF;
  v_ym := date_trunc('month', COALESCE(NEW.payment_date, NEW.date, CURRENT_DATE))::date;
  INSERT INTO mod_group_goals.missions(year_month) VALUES (v_ym)
    ON CONFLICT (year_month) DO NOTHING;
  INSERT INTO mod_group_goals.entries(
    hub_company_id, year_month, entry_date, amount, source, source_ref, description
  ) VALUES (
    NEW.hub_company_id, v_ym,
    COALESCE(NEW.payment_date, NEW.date, CURRENT_DATE),
    NEW.amount, 'cash_entry', v_ref,
    COALESCE(NEW.description, 'Receita financeira')
  ) ON CONFLICT (hub_company_id, source_ref) DO NOTHING;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_group_goal_from_cash_entry ON mod_finance.cash_entries;
CREATE TRIGGER trg_group_goal_from_cash_entry
AFTER INSERT OR UPDATE OF status, amount, type ON mod_finance.cash_entries
FOR EACH ROW EXECUTE FUNCTION mod_group_goals.fn_cash_to_entry();

CREATE OR REPLACE FUNCTION mod_group_goals.tg_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_touch_entries ON mod_group_goals.entries;
CREATE TRIGGER trg_touch_entries BEFORE UPDATE ON mod_group_goals.entries
FOR EACH ROW EXECUTE FUNCTION mod_group_goals.tg_touch_updated_at();

DROP TRIGGER IF EXISTS trg_touch_missions ON mod_group_goals.missions;
CREATE TRIGGER trg_touch_missions BEFORE UPDATE ON mod_group_goals.missions
FOR EACH ROW EXECUTE FUNCTION mod_group_goals.tg_touch_updated_at();

GRANT USAGE ON SCHEMA mod_group_goals TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON mod_group_goals.missions TO authenticated;
GRANT ALL ON mod_group_goals.missions TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON mod_group_goals.entries TO authenticated;
GRANT ALL ON mod_group_goals.entries TO service_role;

ALTER TABLE mod_group_goals.missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_group_goals.entries  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "grp_missions_select"
ON mod_group_goals.missions FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM core.core_user_companies uc
    WHERE uc.user_id = auth.uid()
      AND uc.company_id IN (
        'f7e8d9c0-1234-5678-9abc-def012345678'::uuid,
        'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
      )
  )
);

CREATE POLICY "grp_missions_admin_write"
ON mod_group_goals.missions FOR ALL TO authenticated
USING (public.user_has_role(ARRAY['superadmin','admin_grupo','gerente_geral','diretoria_loja','diretoria_madereira','gerente_comercial','gerente_financeiro']))
WITH CHECK (public.user_has_role(ARRAY['superadmin','admin_grupo','gerente_geral','diretoria_loja','diretoria_madereira','gerente_comercial','gerente_financeiro']));

CREATE POLICY "grp_entries_select"
ON mod_group_goals.entries FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM core.core_user_companies uc
    WHERE uc.user_id = auth.uid()
      AND uc.company_id IN (
        'f7e8d9c0-1234-5678-9abc-def012345678'::uuid,
        'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
      )
  )
);

CREATE POLICY "grp_entries_insert"
ON mod_group_goals.entries FOR INSERT TO authenticated
WITH CHECK (
  created_by = auth.uid()
  AND hub_company_id IN (
    'f7e8d9c0-1234-5678-9abc-def012345678'::uuid,
    'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  AND EXISTS (
    SELECT 1 FROM core.core_user_companies uc
    WHERE uc.user_id = auth.uid() AND uc.company_id = entries.hub_company_id
  )
);

CREATE POLICY "grp_entries_update"
ON mod_group_goals.entries FOR UPDATE TO authenticated
USING (created_by = auth.uid() OR public.user_has_role(ARRAY['superadmin','admin_grupo','gerente_geral','diretoria_loja','diretoria_madereira','gerente_comercial','gerente_financeiro']));

CREATE POLICY "grp_entries_delete"
ON mod_group_goals.entries FOR DELETE TO authenticated
USING (created_by = auth.uid() OR public.user_has_role(ARRAY['superadmin','admin_grupo','gerente_geral','diretoria_loja','diretoria_madereira','gerente_comercial','gerente_financeiro']));

CREATE OR REPLACE VIEW public.vw_group_missions AS
SELECT id, year_month, target_madeiras, target_moveis, target_total, created_at, updated_at
FROM mod_group_goals.missions;

CREATE OR REPLACE VIEW public.vw_group_entries AS
SELECT id, hub_company_id, year_month, entry_date, amount, source::text AS source,
       source_ref, description, created_by, created_at, updated_at
FROM mod_group_goals.entries;

GRANT SELECT ON public.vw_group_missions TO authenticated;
GRANT SELECT ON public.vw_group_entries  TO authenticated;

SELECT mod_group_goals.ensure_current_mission();

INSERT INTO mod_group_goals.entries(
  hub_company_id, year_month, entry_date, amount, source, source_ref, description
)
SELECT
  q.hub_company_id,
  date_trunc('month', COALESCE(q.converted_at, q.updated_at, q.created_at))::date,
  COALESCE(q.converted_at::date, q.updated_at::date, q.created_at::date),
  COALESCE(q.amount_net, q.amount_total, 0),
  'quote_won',
  'quote:'||q.id::text,
  'Orçamento ' || COALESCE(q.quote_number, q.id::text)
FROM mod_crm.mod_crm_quotes q
WHERE q.status = 'won'
  AND q.hub_company_id IN (
    'f7e8d9c0-1234-5678-9abc-def012345678'::uuid,
    'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  AND COALESCE(q.amount_net, q.amount_total, 0) > 0
  AND date_trunc('month', COALESCE(q.converted_at, q.updated_at, q.created_at))
      = date_trunc('month', CURRENT_DATE)
ON CONFLICT (hub_company_id, source_ref) DO NOTHING;

INSERT INTO mod_group_goals.entries(
  hub_company_id, year_month, entry_date, amount, source, source_ref, description
)
SELECT
  c.hub_company_id,
  date_trunc('month', COALESCE(c.payment_date, c.date, CURRENT_DATE))::date,
  COALESCE(c.payment_date, c.date, CURRENT_DATE),
  c.amount,
  'cash_entry',
  CASE WHEN c.source_ref LIKE 'quote:%' THEN c.source_ref ELSE 'cash:'||c.id::text END,
  COALESCE(c.description, 'Receita financeira')
FROM mod_finance.cash_entries c
WHERE c.type = 'receita'
  AND c.status IN ('pago','conciliado')
  AND COALESCE(c.amount,0) > 0
  AND c.hub_company_id IN (
    'f7e8d9c0-1234-5678-9abc-def012345678'::uuid,
    'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid
  )
  AND date_trunc('month', COALESCE(c.payment_date, c.date, CURRENT_DATE))
      = date_trunc('month', CURRENT_DATE)
ON CONFLICT (hub_company_id, source_ref) DO NOTHING;
