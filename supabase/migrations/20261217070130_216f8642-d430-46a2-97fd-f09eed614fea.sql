-- ============ Tabelas ============
CREATE TABLE mod_rh.payslips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id uuid NOT NULL,
  employee_id uuid NOT NULL REFERENCES mod_rh.employees(id) ON DELETE RESTRICT,
  reference_month date NOT NULL,
  kind text NOT NULL DEFAULT 'mensal' CHECK (kind IN ('mensal','adiantamento','decimo_terceiro','ferias','rescisao')),
  file_path text NOT NULL,
  file_name text NOT NULL,
  file_sha256 text NOT NULL,
  file_size integer,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','viewed','contested','signed','replaced','cancelled')),
  replaces_id uuid REFERENCES mod_rh.payslips(id),
  uploaded_by uuid,
  uploaded_by_name text,
  viewed_at timestamptz,
  contested_at timestamptz,
  signed_at timestamptz,
  signature jsonb,
  cancel_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payslips_company_month_idx ON mod_rh.payslips (hub_company_id, reference_month DESC);
CREATE INDEX payslips_employee_idx ON mod_rh.payslips (employee_id, reference_month DESC);
CREATE INDEX payslips_replaces_idx ON mod_rh.payslips (replaces_id);
CREATE UNIQUE INDEX payslips_one_active_idx ON mod_rh.payslips (employee_id, reference_month, kind)
  WHERE status NOT IN ('replaced','cancelled');

CREATE TABLE mod_rh.payslip_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payslip_id uuid NOT NULL REFERENCES mod_rh.payslips(id) ON DELETE RESTRICT,
  hub_company_id uuid NOT NULL,
  employee_id uuid NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('uploaded','viewed','contested','answered','signed','replaced','cancelled')),
  actor_user_id uuid,
  actor_name text,
  actor_role text CHECK (actor_role IN ('gestor','funcionario')),
  message text,
  ip text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payslip_events_payslip_idx ON mod_rh.payslip_events (payslip_id, created_at);
CREATE INDEX payslip_events_employee_idx ON mod_rh.payslip_events (employee_id);

GRANT SELECT ON mod_rh.payslips, mod_rh.payslip_events TO authenticated;
GRANT ALL ON mod_rh.payslips, mod_rh.payslip_events TO service_role;

ALTER TABLE mod_rh.payslips ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_rh.payslip_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY payslips_select ON mod_rh.payslips FOR SELECT TO authenticated
  USING ((SELECT mod_rh.rh_can_manage(hub_company_id))
         OR (status <> 'cancelled' AND employee_id IN (SELECT mod_rh.rh_my_employee_ids())));
CREATE POLICY payslip_events_select ON mod_rh.payslip_events FOR SELECT TO authenticated
  USING ((SELECT mod_rh.rh_can_manage(hub_company_id))
         OR employee_id IN (SELECT mod_rh.rh_my_employee_ids()));

-- ============ Imutabilidade ============
CREATE OR REPLACE FUNCTION mod_rh.payslips_guard() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status = 'signed' THEN RAISE EXCEPTION 'Holerite assinado não pode ser apagado'; END IF;
    RETURN OLD;
  END IF;
  IF OLD.status = 'signed' THEN RAISE EXCEPTION 'Holerite assinado não pode ser alterado'; END IF;
  IF NEW.file_path IS DISTINCT FROM OLD.file_path OR NEW.file_sha256 IS DISTINCT FROM OLD.file_sha256
     OR NEW.employee_id IS DISTINCT FROM OLD.employee_id OR NEW.hub_company_id IS DISTINCT FROM OLD.hub_company_id THEN
    RAISE EXCEPTION 'O arquivo do holerite não pode ser trocado; envie uma nova versão';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER payslips_guard_trg BEFORE UPDATE OR DELETE ON mod_rh.payslips
  FOR EACH ROW EXECUTE FUNCTION mod_rh.payslips_guard();

CREATE OR REPLACE FUNCTION mod_rh.payslip_events_guard() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  RAISE EXCEPTION 'O histórico do holerite não pode ser alterado';
END $$;
CREATE TRIGGER payslip_events_guard_trg BEFORE UPDATE OR DELETE ON mod_rh.payslip_events
  FOR EACH ROW EXECUTE FUNCTION mod_rh.payslip_events_guard();

-- ============ Views de leitura ============
CREATE VIEW public.vw_mod_rh_holerites WITH (security_invoker = on) AS
  SELECT p.id, p.hub_company_id, p.employee_id, e.name AS employee_name, p.reference_month, p.kind,
         p.file_path, p.file_name, p.file_sha256, p.file_size, p.notes, p.status, p.replaces_id,
         p.uploaded_by, p.uploaded_by_name, p.viewed_at, p.contested_at, p.signed_at, p.signature,
         p.cancel_reason, p.created_at, p.updated_at
  FROM mod_rh.payslips p JOIN mod_rh.employees e ON e.id = p.employee_id;
CREATE VIEW public.vw_mod_rh_holerite_eventos WITH (security_invoker = on) AS
  SELECT id, payslip_id, hub_company_id, employee_id, event_type, actor_user_id, actor_name, actor_role,
         message, ip, user_agent, created_at
  FROM mod_rh.payslip_events;
GRANT SELECT ON public.vw_mod_rh_holerites, public.vw_mod_rh_holerite_eventos TO authenticated;
GRANT SELECT ON public.vw_mod_rh_holerites, public.vw_mod_rh_holerite_eventos TO service_role;

-- ============ Funções usadas somente pelo servidor ============
CREATE OR REPLACE FUNCTION public.rh_payslip_get(_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT to_jsonb(p) || jsonb_build_object('employee_user_id', e.user_id, 'employee_name', e.name, 'employee_cpf', e.cpf)
  FROM mod_rh.payslips p JOIN mod_rh.employees e ON e.id = p.employee_id WHERE p.id = _id
$$;

CREATE OR REPLACE FUNCTION public.rh_payslip_publish(_p jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_company uuid := (_p->>'company_id')::uuid;
  v_employee uuid := (_p->>'employee_id')::uuid;
  v_replaces uuid := NULLIF(_p->>'replaces_id','')::uuid;
  v_old mod_rh.payslips%ROWTYPE;
  v_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM mod_rh.employees e WHERE e.id = v_employee AND e.hub_company_id = v_company) THEN
    RAISE EXCEPTION 'EMPLOYEE_NOT_FOUND';
  END IF;
  IF v_replaces IS NOT NULL THEN
    SELECT * INTO v_old FROM mod_rh.payslips WHERE id = v_replaces FOR UPDATE;
    IF NOT FOUND OR v_old.employee_id <> v_employee OR v_old.hub_company_id <> v_company THEN RAISE EXCEPTION 'REPLACED_NOT_FOUND'; END IF;
    IF v_old.status IN ('signed','replaced','cancelled') THEN RAISE EXCEPTION 'REPLACED_LOCKED'; END IF;
    UPDATE mod_rh.payslips SET status = 'replaced' WHERE id = v_replaces;
    INSERT INTO mod_rh.payslip_events (payslip_id, hub_company_id, employee_id, event_type, actor_user_id, actor_name, actor_role, message, ip, user_agent)
    VALUES (v_replaces, v_company, v_employee, 'replaced', (_p->>'actor_id')::uuid, _p->>'actor_name', 'gestor', NULLIF(_p->>'notes',''), _p->>'ip', _p->>'user_agent');
  END IF;
  INSERT INTO mod_rh.payslips (hub_company_id, employee_id, reference_month, kind, file_path, file_name, file_sha256, file_size, notes, replaces_id, uploaded_by, uploaded_by_name)
  VALUES (v_company, v_employee, (_p->>'reference_month')::date, COALESCE(NULLIF(_p->>'kind',''),'mensal'), _p->>'file_path', _p->>'file_name',
          _p->>'file_sha256', NULLIF(_p->>'file_size','')::integer, NULLIF(_p->>'notes',''), v_replaces, (_p->>'actor_id')::uuid, _p->>'actor_name')
  RETURNING id INTO v_id;
  INSERT INTO mod_rh.payslip_events (payslip_id, hub_company_id, employee_id, event_type, actor_user_id, actor_name, actor_role, message, ip, user_agent)
  VALUES (v_id, v_company, v_employee, 'uploaded', (_p->>'actor_id')::uuid, _p->>'actor_name', 'gestor', NULLIF(_p->>'notes',''), _p->>'ip', _p->>'user_agent');
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.rh_payslip_apply(_id uuid, _patch jsonb, _event jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_row mod_rh.payslips%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM mod_rh.payslips WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PAYSLIP_NOT_FOUND'; END IF;
  IF _patch IS NOT NULL AND _patch <> '{}'::jsonb THEN
    IF _patch ? 'expected_status' AND v_row.status <> (_patch->>'expected_status') THEN RAISE EXCEPTION 'STATUS_CHANGED'; END IF;
    UPDATE mod_rh.payslips SET
      status = COALESCE(_patch->>'status', status),
      viewed_at = COALESCE((_patch->>'viewed_at')::timestamptz, viewed_at),
      contested_at = COALESCE((_patch->>'contested_at')::timestamptz, contested_at),
      signed_at = COALESCE((_patch->>'signed_at')::timestamptz, signed_at),
      signature = COALESCE(_patch->'signature', signature),
      cancel_reason = COALESCE(_patch->>'cancel_reason', cancel_reason)
    WHERE id = _id;
  END IF;
  IF _event IS NOT NULL THEN
    INSERT INTO mod_rh.payslip_events (payslip_id, hub_company_id, employee_id, event_type, actor_user_id, actor_name, actor_role, message, ip, user_agent)
    VALUES (_id, v_row.hub_company_id, v_row.employee_id, _event->>'event_type', NULLIF(_event->>'actor_id','')::uuid, _event->>'actor_name',
            _event->>'actor_role', NULLIF(_event->>'message',''), _event->>'ip', _event->>'user_agent');
  END IF;
  RETURN public.rh_payslip_get(_id);
END $$;

REVOKE ALL ON FUNCTION public.rh_payslip_get(uuid), public.rh_payslip_publish(jsonb), public.rh_payslip_apply(uuid, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rh_payslip_get(uuid), public.rh_payslip_publish(jsonb), public.rh_payslip_apply(uuid, jsonb, jsonb) TO service_role;

-- ============ Arquivos (bucket hr-payslips): {empresa}/{funcionario}/{arquivo}.pdf ============
CREATE POLICY hr_payslips_manager_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'hr-payslips' AND owner = (SELECT auth.uid())
              AND (SELECT mod_rh.rh_can_manage(((storage.foldername(name))[1])::uuid)));
CREATE POLICY hr_payslips_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'hr-payslips' AND (
    (SELECT mod_rh.rh_can_manage(((storage.foldername(name))[1])::uuid))
    OR ((storage.foldername(name))[2])::uuid IN (SELECT mod_rh.rh_my_employee_ids())));