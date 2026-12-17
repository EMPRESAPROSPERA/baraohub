-- ===== Helpers =====
CREATE OR REPLACE FUNCTION public.rh_can_manage(_company uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, core AS $$
  SELECT EXISTS (
    SELECT 1 FROM core.profiles p
    WHERE p.user_id = auth.uid()
      AND (
        p.role IN ('superadmin'::core_user_role, 'admin'::core_user_role)
        OR (p.role = 'manager'::core_user_role AND EXISTS (
              SELECT 1 FROM core.core_user_companies uc
              WHERE uc.user_id = auth.uid() AND uc.company_id = _company))
      )
  )
$$;
REVOKE EXECUTE ON FUNCTION public.rh_can_manage(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rh_can_manage(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.rh_is_company_member(_company uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, core AS $$
  SELECT EXISTS (SELECT 1 FROM core.core_user_companies uc WHERE uc.user_id = auth.uid() AND uc.company_id = _company)
      OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = auth.uid() AND p.role IN ('superadmin'::core_user_role, 'admin'::core_user_role))
$$;
REVOKE EXECUTE ON FUNCTION public.rh_is_company_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rh_is_company_member(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.rh_my_employee_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, mod_rh AS $$
  SELECT e.id FROM mod_rh.employees e WHERE e.user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.rh_my_employee_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rh_my_employee_ids() TO authenticated, service_role;

-- ===== Cadastro de rosto =====
CREATE TABLE mod_rh.face_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL UNIQUE REFERENCES mod_rh.employees(id) ON DELETE CASCADE,
  hub_company_id uuid NOT NULL REFERENCES core.core_companies(id),
  descriptors jsonb NOT NULL,
  reference_photo_path text,
  consent_accepted_at timestamptz NOT NULL,
  consent_registered_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (id, employee_id, hub_company_id, consent_accepted_at, consent_registered_by, updated_at) ON mod_rh.face_enrollments TO authenticated;
GRANT ALL ON mod_rh.face_enrollments TO service_role;
ALTER TABLE mod_rh.face_enrollments ENABLE ROW LEVEL SECURITY;
CREATE POLICY face_enrollments_select ON mod_rh.face_enrollments FOR SELECT TO authenticated
  USING ((SELECT public.rh_can_manage(hub_company_id)) OR employee_id IN (SELECT public.rh_my_employee_ids()));

CREATE VIEW public.vw_mod_rh_rostos WITH (security_invoker = on) AS
  SELECT employee_id, hub_company_id, consent_accepted_at, updated_at FROM mod_rh.face_enrollments;
GRANT SELECT ON public.vw_mod_rh_rostos TO authenticated;
GRANT ALL ON public.vw_mod_rh_rostos TO service_role;

-- ===== Batidas =====
CREATE TABLE mod_rh.time_punches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES mod_rh.employees(id) ON DELETE CASCADE,
  hub_company_id uuid NOT NULL REFERENCES core.core_companies(id),
  punch_date date NOT NULL,
  punch_type text NOT NULL CHECK (punch_type IN ('in','break_start','break_end','out')),
  punched_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'face' CHECK (source IN ('face','manual')),
  device text CHECK (device IN ('kiosk','mobile')),
  match_distance numeric,
  photo_path text,
  latitude numeric,
  longitude numeric,
  accuracy_m numeric,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (employee_id, punch_date, punch_type)
);
CREATE INDEX time_punches_company_date_idx ON mod_rh.time_punches (hub_company_id, punch_date);
GRANT SELECT ON mod_rh.time_punches TO authenticated;
GRANT ALL ON mod_rh.time_punches TO service_role;
ALTER TABLE mod_rh.time_punches ENABLE ROW LEVEL SECURITY;
CREATE POLICY time_punches_select ON mod_rh.time_punches FOR SELECT TO authenticated
  USING ((SELECT public.rh_can_manage(hub_company_id)) OR employee_id IN (SELECT public.rh_my_employee_ids()));

CREATE VIEW public.vw_mod_rh_batidas_ponto WITH (security_invoker = on) AS
  SELECT id, employee_id, hub_company_id, punch_date, punch_type, punched_at, source, device,
         match_distance, photo_path, latitude, longitude, accuracy_m, created_by, created_at
  FROM mod_rh.time_punches;
GRANT SELECT ON public.vw_mod_rh_batidas_ponto TO authenticated;
GRANT ALL ON public.vw_mod_rh_batidas_ponto TO service_role;

-- ===== Jornada =====
CREATE TABLE mod_rh.work_schedules (
  employee_id uuid PRIMARY KEY REFERENCES mod_rh.employees(id) ON DELETE CASCADE,
  hub_company_id uuid NOT NULL REFERENCES core.core_companies(id),
  daily_hours numeric NOT NULL DEFAULT 8,
  start_time time,
  late_tolerance_min integer NOT NULL DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON mod_rh.work_schedules TO authenticated;
GRANT ALL ON mod_rh.work_schedules TO service_role;
ALTER TABLE mod_rh.work_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY work_schedules_select ON mod_rh.work_schedules FOR SELECT TO authenticated
  USING ((SELECT public.rh_is_company_member(hub_company_id)));
CREATE POLICY work_schedules_insert ON mod_rh.work_schedules FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.rh_can_manage(hub_company_id)));
CREATE POLICY work_schedules_update ON mod_rh.work_schedules FOR UPDATE TO authenticated
  USING ((SELECT public.rh_can_manage(hub_company_id))) WITH CHECK ((SELECT public.rh_can_manage(hub_company_id)));
CREATE POLICY work_schedules_delete ON mod_rh.work_schedules FOR DELETE TO authenticated
  USING ((SELECT public.rh_can_manage(hub_company_id)));

CREATE VIEW public.vw_mod_rh_jornadas WITH (security_invoker = on) AS
  SELECT employee_id, hub_company_id, daily_hours, start_time, late_tolerance_min, created_at, updated_at
  FROM mod_rh.work_schedules;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_rh_jornadas TO authenticated;
GRANT ALL ON public.vw_mod_rh_jornadas TO service_role;

-- ===== Ponto diário (tabela existente, só acréscimos) =====
ALTER TABLE mod_rh.time_tracking
  ADD COLUMN employee_id uuid REFERENCES mod_rh.employees(id) ON DELETE CASCADE,
  ADD COLUMN source text NOT NULL DEFAULT 'manual',
  ADD COLUMN edited_by uuid,
  ADD COLUMN edited_at timestamptz,
  ADD COLUMN edit_reason text;
ALTER TABLE mod_rh.time_tracking ALTER COLUMN user_id DROP NOT NULL;
CREATE UNIQUE INDEX time_tracking_employee_date_uidx ON mod_rh.time_tracking (employee_id, date) WHERE employee_id IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON mod_rh.time_tracking TO authenticated;

CREATE VIEW public.vw_mod_rh_ponto_diario WITH (security_invoker = on) AS
  SELECT id, employee_id, user_id, date, check_in_time, check_out_time, break_start_time, break_end_time,
         total_hours, overtime_hours, status, notes, source, edited_by, edited_at, edit_reason, created_at, hub_company_id
  FROM mod_rh.time_tracking;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_rh_ponto_diario TO authenticated;
GRANT ALL ON public.vw_mod_rh_ponto_diario TO service_role;

-- ===== Fotos do ponto =====
CREATE POLICY "hr_time_photos_managers_read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'hr-time-photos' AND (SELECT public.rh_can_manage(((storage.foldername(name))[1])::uuid)));

-- ===== RPCs usadas apenas pelas edge functions (service_role) =====
CREATE OR REPLACE FUNCTION public.rh_face_context(_user uuid, _company uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, core, mod_rh AS $$
  SELECT jsonb_build_object(
    'company_code', (SELECT c.code FROM core.core_companies c WHERE c.id = _company),
    'can_manage', EXISTS (
      SELECT 1 FROM core.profiles p WHERE p.user_id = _user AND (
        p.role IN ('superadmin'::core_user_role, 'admin'::core_user_role)
        OR (p.role = 'manager'::core_user_role AND EXISTS (
              SELECT 1 FROM core.core_user_companies uc WHERE uc.user_id = _user AND uc.company_id = _company)))),
    'employee_id', (SELECT e.id FROM mod_rh.employees e
                    WHERE e.user_id = _user AND e.hub_company_id = _company AND COALESCE(e.is_archived, false) = false
                    ORDER BY e.created_at LIMIT 1)
  )
$$;

CREATE OR REPLACE FUNCTION public.rh_face_list(_company uuid)
RETURNS TABLE (employee_id uuid, employee_name text, descriptors jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, mod_rh AS $$
  SELECT f.employee_id, e.name, f.descriptors
  FROM mod_rh.face_enrollments f JOIN mod_rh.employees e ON e.id = f.employee_id
  WHERE f.hub_company_id = _company AND e.hub_company_id = _company AND COALESCE(e.is_archived, false) = false
$$;

CREATE OR REPLACE FUNCTION public.rh_face_upsert(_employee uuid, _company uuid, _descriptors jsonb, _photo_path text, _by uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, mod_rh AS $$
DECLARE _id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM mod_rh.employees e WHERE e.id = _employee AND e.hub_company_id = _company) THEN
    RAISE EXCEPTION 'Funcionário não pertence a esta empresa';
  END IF;
  INSERT INTO mod_rh.face_enrollments (employee_id, hub_company_id, descriptors, reference_photo_path, consent_accepted_at, consent_registered_by)
  VALUES (_employee, _company, _descriptors, _photo_path, now(), _by)
  ON CONFLICT (employee_id) DO UPDATE SET descriptors = EXCLUDED.descriptors, reference_photo_path = EXCLUDED.reference_photo_path,
    consent_accepted_at = now(), consent_registered_by = EXCLUDED.consent_registered_by, updated_at = now()
  RETURNING id INTO _id;
  RETURN _id;
END $$;

CREATE OR REPLACE FUNCTION public.rh_face_delete(_employee uuid, _company uuid)
RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path = public, mod_rh AS $$
  DELETE FROM mod_rh.face_enrollments f WHERE f.employee_id = _employee AND f.hub_company_id = _company
  RETURNING f.reference_photo_path
$$;

CREATE OR REPLACE FUNCTION public.rh_punch_day(_employee uuid, _date date)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, mod_rh AS $$
  SELECT jsonb_build_object(
    'employee_name', (SELECT e.name FROM mod_rh.employees e WHERE e.id = _employee),
    'punches', COALESCE((SELECT jsonb_agg(jsonb_build_object('type', p.punch_type, 'at', p.punched_at) ORDER BY p.punched_at)
                         FROM mod_rh.time_punches p WHERE p.employee_id = _employee AND p.punch_date = _date), '[]'::jsonb),
    'daily_hours', COALESCE((SELECT s.daily_hours FROM mod_rh.work_schedules s WHERE s.employee_id = _employee), 8),
    'start_time', (SELECT s.start_time FROM mod_rh.work_schedules s WHERE s.employee_id = _employee),
    'late_tolerance_min', COALESCE((SELECT s.late_tolerance_min FROM mod_rh.work_schedules s WHERE s.employee_id = _employee), 10)
  )
$$;

CREATE OR REPLACE FUNCTION public.rh_punch_register(
  _employee uuid, _company uuid, _date date, _type text, _at timestamptz, _device text, _distance numeric,
  _photo_path text, _lat numeric, _lng numeric, _acc numeric, _by uuid,
  _check_in time, _break_start time, _break_end time, _check_out time,
  _total numeric, _overtime numeric, _status text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, mod_rh AS $$
DECLARE _id uuid; _user uuid;
BEGIN
  SELECT e.user_id INTO _user FROM mod_rh.employees e WHERE e.id = _employee AND e.hub_company_id = _company;
  IF NOT FOUND THEN RAISE EXCEPTION 'Funcionário não pertence a esta empresa'; END IF;

  INSERT INTO mod_rh.time_punches (employee_id, hub_company_id, punch_date, punch_type, punched_at, source, device,
                                   match_distance, photo_path, latitude, longitude, accuracy_m, created_by)
  VALUES (_employee, _company, _date, _type, _at, 'face', _device, _distance, _photo_path, _lat, _lng, _acc, _by)
  RETURNING id INTO _id;

  INSERT INTO mod_rh.time_tracking (employee_id, user_id, date, check_in_time, break_start_time, break_end_time, check_out_time,
                                    total_hours, overtime_hours, status, source, hub_company_id)
  VALUES (_employee, _user, _date, _check_in, _break_start, _break_end, _check_out, _total, COALESCE(_overtime, 0), _status, 'face', _company)
  ON CONFLICT (employee_id, date) WHERE employee_id IS NOT NULL DO UPDATE SET
    check_in_time = COALESCE(mod_rh.time_tracking.check_in_time, EXCLUDED.check_in_time),
    break_start_time = COALESCE(mod_rh.time_tracking.break_start_time, EXCLUDED.break_start_time),
    break_end_time = COALESCE(mod_rh.time_tracking.break_end_time, EXCLUDED.break_end_time),
    check_out_time = COALESCE(mod_rh.time_tracking.check_out_time, EXCLUDED.check_out_time),
    total_hours = EXCLUDED.total_hours,
    overtime_hours = EXCLUDED.overtime_hours;
  RETURN _id;
END $$;

REVOKE EXECUTE ON FUNCTION public.rh_face_context(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rh_face_list(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rh_face_upsert(uuid, uuid, jsonb, text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rh_face_delete(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rh_punch_day(uuid, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rh_punch_register(uuid, uuid, date, text, timestamptz, text, numeric, text, numeric, numeric, numeric, uuid, time, time, time, time, numeric, numeric, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rh_face_context(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.rh_face_list(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.rh_face_upsert(uuid, uuid, jsonb, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.rh_face_delete(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.rh_punch_day(uuid, date) TO service_role;
GRANT EXECUTE ON FUNCTION public.rh_punch_register(uuid, uuid, date, text, timestamptz, text, numeric, text, numeric, numeric, numeric, uuid, time, time, time, time, numeric, numeric, text) TO service_role;