-- RH Barão das Madeiras: estrutura do banco como está em produção (Postgres / Supabase).
-- Gerado a partir do banco real em 17/12/2026. Schema dos dados: mod_rh (não exposto na API).
-- O aplicativo lê e grava pelas views public.vw_mod_rh_*.
-- FORA DESTE ARQUIVO, a pedido: histórico de funcionários (mod_rh.employee_history, sua view e o bucket hr-employee-documents).
-- Dependências externas ao RH: core.profiles, core.core_user_companies, core.core_companies, auth.users, auth.uid().
-- Ordem para recriar: schema e tabelas -> restrições -> índices -> funções -> gatilhos -> RLS e políticas -> views -> regras das views -> permissões -> buckets e políticas de arquivos.

CREATE SCHEMA IF NOT EXISTS mod_rh;
GRANT USAGE ON SCHEMA mod_rh TO anon, authenticated, service_role;


-- ============================================================================
-- 1. TABELAS
-- ============================================================================

CREATE TABLE mod_rh.candidates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  position_applied text NOT NULL,
  experience_years integer DEFAULT 0,
  education_level text,
  skills jsonb,
  resume_url text,
  linkedin_profile text,
  classification text DEFAULT 'C'::text,
  classification_score integer DEFAULT 0,
  status text DEFAULT 'novo'::text,
  source text,
  created_by uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  resume_file_url text,
  hub_company_id uuid
);

CREATE TABLE mod_rh.credential_emails (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  employee_email text NOT NULL,
  employee_name text NOT NULL,
  status text NOT NULL,
  resend_count integer DEFAULT 0,
  last_resent_at timestamp with time zone,
  error_message text,
  hub_company_id uuid,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE mod_rh.employees (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  name text NOT NULL,
  email text,
  cpf text,
  phone text,
  birth_date date,
  address text,
  "position" text,
  department text,
  salary numeric,
  hire_date date,
  role text DEFAULT 'colaborador'::text,
  is_archived boolean DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  hub_company_id uuid NOT NULL
);

CREATE TABLE mod_rh.face_enrollments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  hub_company_id uuid NOT NULL,
  descriptors jsonb NOT NULL,
  reference_photo_path text,
  consent_accepted_at timestamp with time zone NOT NULL,
  consent_registered_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE mod_rh.grades (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  hub_company_id uuid
);

CREATE TABLE mod_rh.interview_answers (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  interview_id uuid NOT NULL,
  question_id uuid NOT NULL,
  answer text,
  score integer,
  interviewer_notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE mod_rh.interview_questions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  interview_type text NOT NULL,
  question text NOT NULL,
  category text NOT NULL,
  weight integer DEFAULT 1,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE mod_rh.interviews (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  candidate_id uuid NOT NULL,
  interviewer_id uuid NOT NULL,
  interview_type text NOT NULL,
  scheduled_date timestamp with time zone NOT NULL,
  duration_minutes integer DEFAULT 60,
  status text DEFAULT 'agendada'::text,
  location text DEFAULT 'online'::text,
  meeting_link text,
  notes text,
  score integer,
  approved boolean DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  hub_company_id uuid
);

CREATE TABLE mod_rh.payslip_events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  payslip_id uuid NOT NULL,
  hub_company_id uuid NOT NULL,
  employee_id uuid NOT NULL,
  event_type text NOT NULL,
  actor_user_id uuid,
  actor_name text,
  actor_role text,
  message text,
  ip text,
  user_agent text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE mod_rh.payslips (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  hub_company_id uuid NOT NULL,
  employee_id uuid NOT NULL,
  reference_month date NOT NULL,
  kind text NOT NULL DEFAULT 'mensal'::text,
  file_path text NOT NULL,
  file_name text NOT NULL,
  file_sha256 text NOT NULL,
  file_size integer,
  notes text,
  status text NOT NULL DEFAULT 'pending'::text,
  replaces_id uuid,
  uploaded_by uuid,
  uploaded_by_name text,
  viewed_at timestamp with time zone,
  contested_at timestamp with time zone,
  signed_at timestamp with time zone,
  signature jsonb,
  cancel_reason text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE mod_rh.time_punches (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL,
  hub_company_id uuid NOT NULL,
  punch_date date NOT NULL,
  punch_type text NOT NULL,
  punched_at timestamp with time zone NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'face'::text,
  device text,
  match_distance numeric,
  photo_path text,
  latitude numeric,
  longitude numeric,
  accuracy_m numeric,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE mod_rh.time_tracking (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  date date NOT NULL,
  check_in_time time without time zone,
  check_out_time time without time zone,
  break_start_time time without time zone,
  break_end_time time without time zone,
  total_hours numeric,
  overtime_hours numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'present'::text,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  hub_company_id uuid,
  employee_id uuid,
  source text NOT NULL DEFAULT 'manual'::text,
  edited_by uuid,
  edited_at timestamp with time zone,
  edit_reason text
);

CREATE TABLE mod_rh.work_schedules (
  employee_id uuid NOT NULL,
  hub_company_id uuid NOT NULL,
  daily_hours numeric NOT NULL DEFAULT 8,
  start_time time without time zone,
  late_tolerance_min integer NOT NULL DEFAULT 10,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);


-- ============================================================================
-- 2. RESTRIÇÕES (chaves primárias, estrangeiras, únicas e validações)
-- ============================================================================

-- mod_rh.candidates
ALTER TABLE mod_rh.candidates ADD CONSTRAINT candidates_pkey_1b015a PRIMARY KEY (id);
ALTER TABLE mod_rh.candidates ADD CONSTRAINT candidates_hub_company_id_fkey FOREIGN KEY (hub_company_id) REFERENCES core.core_companies(id);
ALTER TABLE mod_rh.candidates ADD CONSTRAINT fk_candidates_created_by_a08915 FOREIGN KEY (created_by) REFERENCES core.profiles_legacy_archive(id);
ALTER TABLE mod_rh.candidates ADD CONSTRAINT candidates_classification_check_52e9a7 CHECK ((classification = ANY (ARRAY['A'::text, 'B'::text, 'C'::text, 'D'::text])));
ALTER TABLE mod_rh.candidates ADD CONSTRAINT candidates_classification_score_check_ee7483 CHECK (((classification_score >= 0) AND (classification_score <= 100)));
ALTER TABLE mod_rh.candidates ADD CONSTRAINT candidates_status_check_0f898d CHECK ((status = ANY (ARRAY['novo'::text, 'em_processo'::text, 'contratado'::text, 'rejeitado'::text])));

-- mod_rh.credential_emails
ALTER TABLE mod_rh.credential_emails ADD CONSTRAINT employee_credential_emails_pkey_6ac23c PRIMARY KEY (id);
ALTER TABLE mod_rh.credential_emails ADD CONSTRAINT employee_credential_emails_employee_id_fkey_600796 FOREIGN KEY (employee_id) REFERENCES mod_rh.employees(id) ON DELETE CASCADE;
ALTER TABLE mod_rh.credential_emails ADD CONSTRAINT employee_credential_emails_hub_company_id_fkey_b41e2d FOREIGN KEY (hub_company_id) REFERENCES core.core_companies(id);

-- mod_rh.employees
ALTER TABLE mod_rh.employees ADD CONSTRAINT hr_employees_pkey PRIMARY KEY (id);
ALTER TABLE mod_rh.employees ADD CONSTRAINT hr_employees_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE mod_rh.employees ADD CONSTRAINT mod_rh_funcionarios_hub_company_id_fkey FOREIGN KEY (hub_company_id) REFERENCES core.core_companies(id);

-- mod_rh.face_enrollments
ALTER TABLE mod_rh.face_enrollments ADD CONSTRAINT face_enrollments_employee_id_key UNIQUE (employee_id);
ALTER TABLE mod_rh.face_enrollments ADD CONSTRAINT face_enrollments_pkey PRIMARY KEY (id);
ALTER TABLE mod_rh.face_enrollments ADD CONSTRAINT face_enrollments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES mod_rh.employees(id) ON DELETE CASCADE;
ALTER TABLE mod_rh.face_enrollments ADD CONSTRAINT face_enrollments_hub_company_id_fkey FOREIGN KEY (hub_company_id) REFERENCES core.core_companies(id);

-- mod_rh.grades
ALTER TABLE mod_rh.grades ADD CONSTRAINT grades_pkey_9c333f PRIMARY KEY (id);
ALTER TABLE mod_rh.grades ADD CONSTRAINT fk_grades_hub_company FOREIGN KEY (hub_company_id) REFERENCES core.core_companies(id);

-- mod_rh.interview_answers
ALTER TABLE mod_rh.interview_answers ADD CONSTRAINT interview_answers_pkey_117993 PRIMARY KEY (id);
ALTER TABLE mod_rh.interview_answers ADD CONSTRAINT fk_answers_interview_ad9f43 FOREIGN KEY (interview_id) REFERENCES mod_rh.interviews(id) ON DELETE CASCADE;
ALTER TABLE mod_rh.interview_answers ADD CONSTRAINT fk_answers_question_a8872d FOREIGN KEY (question_id) REFERENCES mod_rh.interview_questions(id);
ALTER TABLE mod_rh.interview_answers ADD CONSTRAINT interview_answers_score_check_5cd368 CHECK (((score >= 1) AND (score <= 5)));

-- mod_rh.interview_questions
ALTER TABLE mod_rh.interview_questions ADD CONSTRAINT interview_questions_pkey_8d1683 PRIMARY KEY (id);
ALTER TABLE mod_rh.interview_questions ADD CONSTRAINT interview_questions_interview_type_check_b1bbd8 CHECK ((interview_type = ANY (ARRAY['triagem'::text, 'tecnica'::text, 'comportamental'::text, 'final'::text])));
ALTER TABLE mod_rh.interview_questions ADD CONSTRAINT interview_questions_weight_check_b48135 CHECK (((weight >= 1) AND (weight <= 5)));

-- mod_rh.interviews
ALTER TABLE mod_rh.interviews ADD CONSTRAINT interviews_pkey_7558b1 PRIMARY KEY (id);
ALTER TABLE mod_rh.interviews ADD CONSTRAINT fk_interviews_candidate_d4afb5 FOREIGN KEY (candidate_id) REFERENCES mod_rh.candidates(id) ON DELETE CASCADE;
ALTER TABLE mod_rh.interviews ADD CONSTRAINT fk_interviews_hub_company FOREIGN KEY (hub_company_id) REFERENCES core.core_companies(id);
ALTER TABLE mod_rh.interviews ADD CONSTRAINT fk_interviews_interviewer_ac014a FOREIGN KEY (interviewer_id) REFERENCES core.profiles_legacy_archive(user_id) ON DELETE SET NULL;
ALTER TABLE mod_rh.interviews ADD CONSTRAINT interviews_interview_type_check_714b04 CHECK ((interview_type = ANY (ARRAY['triagem'::text, 'tecnica'::text, 'comportamental'::text, 'final'::text])));
ALTER TABLE mod_rh.interviews ADD CONSTRAINT interviews_score_check_6a2566 CHECK (((score >= 0) AND (score <= 10)));
ALTER TABLE mod_rh.interviews ADD CONSTRAINT interviews_status_check_44fa2c CHECK ((status = ANY (ARRAY['agendada'::text, 'realizada'::text, 'cancelada'::text])));

-- mod_rh.payslip_events
ALTER TABLE mod_rh.payslip_events ADD CONSTRAINT payslip_events_pkey PRIMARY KEY (id);
ALTER TABLE mod_rh.payslip_events ADD CONSTRAINT payslip_events_payslip_id_fkey FOREIGN KEY (payslip_id) REFERENCES mod_rh.payslips(id) ON DELETE RESTRICT;
ALTER TABLE mod_rh.payslip_events ADD CONSTRAINT payslip_events_actor_role_check CHECK ((actor_role = ANY (ARRAY['gestor'::text, 'funcionario'::text])));
ALTER TABLE mod_rh.payslip_events ADD CONSTRAINT payslip_events_event_type_check CHECK ((event_type = ANY (ARRAY['uploaded'::text, 'viewed'::text, 'contested'::text, 'answered'::text, 'signed'::text, 'replaced'::text, 'cancelled'::text])));

-- mod_rh.payslips
ALTER TABLE mod_rh.payslips ADD CONSTRAINT payslips_pkey PRIMARY KEY (id);
ALTER TABLE mod_rh.payslips ADD CONSTRAINT payslips_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES mod_rh.employees(id) ON DELETE RESTRICT;
ALTER TABLE mod_rh.payslips ADD CONSTRAINT payslips_replaces_id_fkey FOREIGN KEY (replaces_id) REFERENCES mod_rh.payslips(id);
ALTER TABLE mod_rh.payslips ADD CONSTRAINT payslips_kind_check CHECK ((kind = ANY (ARRAY['mensal'::text, 'adiantamento'::text, 'decimo_terceiro'::text, 'ferias'::text, 'rescisao'::text])));
ALTER TABLE mod_rh.payslips ADD CONSTRAINT payslips_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'viewed'::text, 'contested'::text, 'signed'::text, 'replaced'::text, 'cancelled'::text])));

-- mod_rh.time_punches
ALTER TABLE mod_rh.time_punches ADD CONSTRAINT time_punches_employee_id_punch_date_punch_type_key UNIQUE (employee_id, punch_date, punch_type);
ALTER TABLE mod_rh.time_punches ADD CONSTRAINT time_punches_pkey PRIMARY KEY (id);
ALTER TABLE mod_rh.time_punches ADD CONSTRAINT time_punches_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES mod_rh.employees(id) ON DELETE CASCADE;
ALTER TABLE mod_rh.time_punches ADD CONSTRAINT time_punches_hub_company_id_fkey FOREIGN KEY (hub_company_id) REFERENCES core.core_companies(id);
ALTER TABLE mod_rh.time_punches ADD CONSTRAINT time_punches_device_check CHECK ((device = ANY (ARRAY['kiosk'::text, 'mobile'::text])));
ALTER TABLE mod_rh.time_punches ADD CONSTRAINT time_punches_punch_type_check CHECK ((punch_type = ANY (ARRAY['in'::text, 'break_start'::text, 'break_end'::text, 'out'::text])));
ALTER TABLE mod_rh.time_punches ADD CONSTRAINT time_punches_source_check CHECK ((source = ANY (ARRAY['face'::text, 'manual'::text])));

-- mod_rh.time_tracking
ALTER TABLE mod_rh.time_tracking ADD CONSTRAINT employee_time_tracking_pkey_b54c2d PRIMARY KEY (id);
ALTER TABLE mod_rh.time_tracking ADD CONSTRAINT employee_time_tracking_user_id_fkey_d8ec68 FOREIGN KEY (user_id) REFERENCES auth.users(id);
ALTER TABLE mod_rh.time_tracking ADD CONSTRAINT fk_time_tracking_hub_company FOREIGN KEY (hub_company_id) REFERENCES core.core_companies(id);
ALTER TABLE mod_rh.time_tracking ADD CONSTRAINT time_tracking_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES mod_rh.employees(id) ON DELETE CASCADE;

-- mod_rh.work_schedules
ALTER TABLE mod_rh.work_schedules ADD CONSTRAINT work_schedules_pkey PRIMARY KEY (employee_id);
ALTER TABLE mod_rh.work_schedules ADD CONSTRAINT work_schedules_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES mod_rh.employees(id) ON DELETE CASCADE;
ALTER TABLE mod_rh.work_schedules ADD CONSTRAINT work_schedules_hub_company_id_fkey FOREIGN KEY (hub_company_id) REFERENCES core.core_companies(id);


-- ============================================================================
-- 3. ÍNDICES (além dos criados pelas restrições)
-- ============================================================================

-- mod_rh.candidates
CREATE INDEX idx_mod_rh_candidates_hub_company_id ON mod_rh.candidates USING btree (hub_company_id);

-- mod_rh.employees
CREATE INDEX idx_hr_employees_email ON mod_rh.employees USING btree (email) WHERE (email IS NOT NULL);
CREATE INDEX idx_hr_employees_user_id ON mod_rh.employees USING btree (user_id);
CREATE INDEX idx_mod_rh_funcionarios_hub_company_id ON mod_rh.employees USING btree (hub_company_id);

-- mod_rh.face_enrollments
CREATE INDEX face_enrollments_company_idx ON mod_rh.face_enrollments USING btree (hub_company_id);

-- mod_rh.payslip_events
CREATE INDEX payslip_events_employee_idx ON mod_rh.payslip_events USING btree (employee_id);
CREATE INDEX payslip_events_payslip_idx ON mod_rh.payslip_events USING btree (payslip_id, created_at);

-- mod_rh.payslips
CREATE INDEX payslips_company_month_idx ON mod_rh.payslips USING btree (hub_company_id, reference_month DESC);
CREATE INDEX payslips_employee_idx ON mod_rh.payslips USING btree (employee_id, reference_month DESC);
CREATE UNIQUE INDEX payslips_one_active_idx ON mod_rh.payslips USING btree (employee_id, reference_month, kind) WHERE (status <> ALL (ARRAY['replaced'::text, 'cancelled'::text]));
CREATE INDEX payslips_replaces_idx ON mod_rh.payslips USING btree (replaces_id);

-- mod_rh.time_punches
CREATE INDEX time_punches_company_date_idx ON mod_rh.time_punches USING btree (hub_company_id, punch_date);

-- mod_rh.time_tracking
CREATE UNIQUE INDEX time_tracking_employee_date_uidx ON mod_rh.time_tracking USING btree (employee_id, date) WHERE (employee_id IS NOT NULL);

-- mod_rh.work_schedules
CREATE INDEX work_schedules_company_idx ON mod_rh.work_schedules USING btree (hub_company_id);


-- ============================================================================
-- 4. FUNÇÕES (auxiliares de acesso, gatilhos e funções chamadas somente pelo servidor)
-- A linha "-- EXECUTE:" depois de cada função diz quais papéis da API podem executá-la.
-- ============================================================================

-- mod_rh.payslip_events_guard()
CREATE OR REPLACE FUNCTION mod_rh.payslip_events_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  RAISE EXCEPTION 'O histórico do holerite não pode ser alterado';
END $function$
;
-- EXECUTE: authenticated, anon, service_role

-- mod_rh.payslips_guard()
CREATE OR REPLACE FUNCTION mod_rh.payslips_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
END $function$
;
-- EXECUTE: authenticated, anon, service_role

-- mod_rh.rh_can_manage(_company uuid)
CREATE OR REPLACE FUNCTION mod_rh.rh_can_manage(_company uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'core'
AS $function$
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
$function$
;
-- EXECUTE: authenticated, service_role

-- mod_rh.rh_is_company_member(_company uuid)
CREATE OR REPLACE FUNCTION mod_rh.rh_is_company_member(_company uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'core'
AS $function$
  SELECT EXISTS (SELECT 1 FROM core.core_user_companies uc WHERE uc.user_id = auth.uid() AND uc.company_id = _company)
      OR EXISTS (SELECT 1 FROM core.profiles p WHERE p.user_id = auth.uid() AND p.role IN ('superadmin'::core_user_role, 'admin'::core_user_role))
$function$
;
-- EXECUTE: authenticated, service_role

-- mod_rh.rh_my_employee_ids()
CREATE OR REPLACE FUNCTION mod_rh.rh_my_employee_ids()
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'mod_rh'
AS $function$
  SELECT e.id FROM mod_rh.employees e WHERE e.user_id = auth.uid()
$function$
;
-- EXECUTE: authenticated, service_role

-- public.clear_my_must_change_password()
CREATE OR REPLACE FUNCTION public.clear_my_must_change_password()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'core'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  UPDATE core.profiles
    SET must_change_password = false
    WHERE user_id = auth.uid();
END;
$function$
;
-- EXECUTE: authenticated, service_role

-- public.complete_my_password_change()
CREATE OR REPLACE FUNCTION public.complete_my_password_change()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'core'
AS $function$
DECLARE
  changed integer;
BEGIN
  UPDATE core.profiles
  SET must_change_password = false,
      updated_at = now()
  WHERE user_id = auth.uid()
    AND status = 'approved'
    AND is_active = true;

  GET DIAGNOSTICS changed = ROW_COUNT;
  RETURN changed = 1;
END;
$function$
;
-- EXECUTE: authenticated, anon, service_role

-- public.delete_user_full(p_user_id uuid)
CREATE OR REPLACE FUNCTION public.delete_user_full(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'core', 'mod_rh'
AS $function$
DECLARE
  v_email text;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'p_user_id é obrigatório');
  END IF;

  -- Proteger superadmin fixo
  SELECT email INTO v_email FROM core.profiles WHERE user_id = p_user_id;
  IF v_email = '<EMAIL_DO_SUPERADMIN_FIXO>' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Não é possível deletar o superadmin');
  END IF;

  -- 1. Liberar approved_by referências
  UPDATE core.profiles SET approved_by = NULL WHERE approved_by = p_user_id;

  -- 2. Vínculos com empresa
  DELETE FROM core.core_user_companies WHERE user_id = p_user_id;

  -- 3. Roles legadas (se existirem)
  BEGIN
    DELETE FROM core.user_roles_legacy WHERE user_id = p_user_id;
  EXCEPTION WHEN undefined_table THEN NULL;
  END;

  -- 4. Funcionários do RH vinculados
  BEGIN
    DELETE FROM mod_rh.employees WHERE user_id = p_user_id;
  EXCEPTION WHEN undefined_table THEN NULL;
  END;

  -- 5. Perfil principal
  DELETE FROM core.profiles WHERE user_id = p_user_id;

  RETURN jsonb_build_object('success', true);
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$function$
;
-- EXECUTE: authenticated, service_role

-- public.get_my_must_change_password()
CREATE OR REPLACE FUNCTION public.get_my_must_change_password()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'core'
AS $function$
  SELECT COALESCE(
    (SELECT must_change_password FROM core.profiles WHERE user_id = auth.uid()),
    false
  );
$function$
;
-- EXECUTE: authenticated, service_role

-- public.log_candidate_access()
CREATE OR REPLACE FUNCTION public.log_candidate_access()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  INSERT INTO public.audit_logs (
    user_id,
    action,
    table_name,
    record_id,
    old_values,
    new_values
  ) VALUES (
    auth.uid(),
    TG_OP,
    'candidates',
    COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END
  );
  RETURN COALESCE(NEW, OLD);
END;
$function$
;
-- EXECUTE: authenticated, service_role

-- public.rh_face_context(_user uuid, _company uuid)
CREATE OR REPLACE FUNCTION public.rh_face_context(_user uuid, _company uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'core', 'mod_rh'
AS $function$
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
$function$
;
-- EXECUTE: service_role

-- public.rh_face_delete(_employee uuid, _company uuid)
CREATE OR REPLACE FUNCTION public.rh_face_delete(_employee uuid, _company uuid)
 RETURNS text
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'mod_rh'
AS $function$
  DELETE FROM mod_rh.face_enrollments f WHERE f.employee_id = _employee AND f.hub_company_id = _company
  RETURNING f.reference_photo_path
$function$
;
-- EXECUTE: service_role

-- public.rh_face_list(_company uuid)
CREATE OR REPLACE FUNCTION public.rh_face_list(_company uuid)
 RETURNS TABLE(employee_id uuid, employee_name text, descriptors jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'mod_rh'
AS $function$
  SELECT f.employee_id, e.name, f.descriptors
  FROM mod_rh.face_enrollments f JOIN mod_rh.employees e ON e.id = f.employee_id
  WHERE f.hub_company_id = _company AND e.hub_company_id = _company AND COALESCE(e.is_archived, false) = false
$function$
;
-- EXECUTE: service_role

-- public.rh_face_upsert(_employee uuid, _company uuid, _descripto
CREATE OR REPLACE FUNCTION public.rh_face_upsert(_employee uuid, _company uuid, _descriptors jsonb, _photo_path text, _by uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'mod_rh'
AS $function$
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
END $function$
;
-- EXECUTE: service_role

-- public.rh_payslip_apply(_id uuid, _patch jsonb, _event jsonb)
CREATE OR REPLACE FUNCTION public.rh_payslip_apply(_id uuid, _patch jsonb, _event jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
END $function$
;
-- EXECUTE: service_role

-- public.rh_payslip_get(_id uuid)
CREATE OR REPLACE FUNCTION public.rh_payslip_get(_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  SELECT to_jsonb(p) || jsonb_build_object('employee_user_id', e.user_id, 'employee_name', e.name, 'employee_cpf', e.cpf)
  FROM mod_rh.payslips p JOIN mod_rh.employees e ON e.id = p.employee_id WHERE p.id = _id
$function$
;
-- EXECUTE: service_role

-- public.rh_payslip_publish(_p jsonb)
CREATE OR REPLACE FUNCTION public.rh_payslip_publish(_p jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
END $function$
;
-- EXECUTE: service_role

-- public.rh_punch_day(_employee uuid, _date date)
CREATE OR REPLACE FUNCTION public.rh_punch_day(_employee uuid, _date date)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'mod_rh'
AS $function$
  SELECT jsonb_build_object(
    'employee_name', (SELECT e.name FROM mod_rh.employees e WHERE e.id = _employee),
    'punches', COALESCE((SELECT jsonb_agg(jsonb_build_object('type', p.punch_type, 'at', p.punched_at) ORDER BY p.punched_at)
                         FROM mod_rh.time_punches p WHERE p.employee_id = _employee AND p.punch_date = _date), '[]'::jsonb),
    'daily_hours', COALESCE((SELECT s.daily_hours FROM mod_rh.work_schedules s WHERE s.employee_id = _employee), 8),
    'start_time', (SELECT s.start_time FROM mod_rh.work_schedules s WHERE s.employee_id = _employee),
    'late_tolerance_min', COALESCE((SELECT s.late_tolerance_min FROM mod_rh.work_schedules s WHERE s.employee_id = _employee), 10)
  )
$function$
;
-- EXECUTE: service_role

-- public.rh_punch_register(_employee uuid, _company uuid, _date d
CREATE OR REPLACE FUNCTION public.rh_punch_register(_employee uuid, _company uuid, _date date, _type text, _at timestamp with time zone, _device text, _distance numeric, _photo_path text, _lat numeric, _lng numeric, _acc numeric, _by uuid, _check_in time without time zone, _break_start time without time zone, _break_end time without time zone, _check_out time without time zone, _total numeric, _overtime numeric, _status text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'mod_rh'
AS $function$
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
END $function$
;
-- EXECUTE: service_role

-- public.update_updated_at_column()
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$
;
-- EXECUTE: authenticated, anon, service_role


-- ============================================================================
-- 5. GATILHOS
-- ============================================================================

-- mod_rh.candidates
CREATE TRIGGER candidates_audit_trigger AFTER INSERT OR DELETE OR UPDATE ON mod_rh.candidates FOR EACH ROW EXECUTE FUNCTION log_candidate_access();
CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON mod_rh.candidates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- mod_rh.employees
CREATE TRIGGER update_hr_employees_updated_at BEFORE UPDATE ON mod_rh.employees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- mod_rh.grades
CREATE TRIGGER update_grades_updated_at BEFORE UPDATE ON mod_rh.grades FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- mod_rh.interviews
CREATE TRIGGER update_interviews_updated_at BEFORE UPDATE ON mod_rh.interviews FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- mod_rh.payslip_events
CREATE TRIGGER payslip_events_guard_trg BEFORE DELETE OR UPDATE ON mod_rh.payslip_events FOR EACH ROW EXECUTE FUNCTION mod_rh.payslip_events_guard();

-- mod_rh.payslips
CREATE TRIGGER payslips_guard_trg BEFORE DELETE OR UPDATE ON mod_rh.payslips FOR EACH ROW EXECUTE FUNCTION mod_rh.payslips_guard();


-- ============================================================================
-- 6. SEGURANÇA POR LINHA (RLS) E POLÍTICAS
-- ============================================================================

ALTER TABLE mod_rh.candidates ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.credential_emails ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.employees ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.face_enrollments ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.grades ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.interview_answers ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.interview_questions ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.interviews ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.payslip_events ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.payslips ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.time_punches ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.time_tracking ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true
ALTER TABLE mod_rh.work_schedules ENABLE ROW LEVEL SECURITY;  -- rls_enabled=true

-- mod_rh.candidates
CREATE POLICY "Enable access to authenticated users" ON mod_rh.candidates FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);
CREATE POLICY candidates_hub_isolation ON mod_rh.candidates FOR ALL TO public
  USING (((hub_company_id IN ( SELECT core_user_companies.company_id
   FROM core.core_user_companies
  WHERE (core_user_companies.user_id = auth.uid()))) OR (EXISTS ( SELECT 1
   FROM core.profiles
  WHERE ((profiles.user_id = auth.uid()) AND (profiles.role = ANY (ARRAY['superadmin'::core_user_role, 'admin'::core_user_role])))))));

-- mod_rh.credential_emails
CREATE POLICY "Enable access to authenticated users" ON mod_rh.credential_emails FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);
CREATE POLICY credential_emails_hub_isolation ON mod_rh.credential_emails FOR ALL TO public
  USING (((hub_company_id IN ( SELECT core_user_companies.company_id
   FROM core.core_user_companies
  WHERE (core_user_companies.user_id = auth.uid()))) OR (EXISTS ( SELECT 1
   FROM core.profiles
  WHERE ((profiles.user_id = auth.uid()) AND (profiles.role = ANY (ARRAY['superadmin'::core_user_role, 'admin'::core_user_role])))))));

-- mod_rh.employees
CREATE POLICY "Tenant isolation for employees" ON mod_rh.employees FOR ALL TO authenticated
  USING ((hub_company_id IN ( SELECT core_user_companies.company_id
   FROM core.core_user_companies
  WHERE (core_user_companies.user_id = auth.uid()))));
CREATE POLICY employees_hub_isolation ON mod_rh.employees FOR ALL TO public
  USING (((hub_company_id IN ( SELECT core_user_companies.company_id
   FROM core.core_user_companies
  WHERE (core_user_companies.user_id = auth.uid()))) OR (EXISTS ( SELECT 1
   FROM core.profiles
  WHERE ((profiles.user_id = auth.uid()) AND (profiles.role = ANY (ARRAY['superadmin'::core_user_role, 'admin'::core_user_role])))))));

-- mod_rh.face_enrollments
CREATE POLICY face_enrollments_select ON mod_rh.face_enrollments FOR SELECT TO authenticated
  USING ((( SELECT mod_rh.rh_can_manage(face_enrollments.hub_company_id) AS rh_can_manage) OR (employee_id IN ( SELECT mod_rh.rh_my_employee_ids() AS rh_my_employee_ids))));

-- mod_rh.grades
CREATE POLICY "Enable access to authenticated users" ON mod_rh.grades FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);
CREATE POLICY grades_hub_isolation ON mod_rh.grades FOR ALL TO public
  USING (((hub_company_id IN ( SELECT core_user_companies.company_id
   FROM core.core_user_companies
  WHERE (core_user_companies.user_id = auth.uid()))) OR (EXISTS ( SELECT 1
   FROM core.profiles
  WHERE ((profiles.user_id = auth.uid()) AND (profiles.role = ANY (ARRAY['superadmin'::core_user_role, 'admin'::core_user_role])))))));

-- mod_rh.interview_answers
CREATE POLICY "Enable access to authenticated users" ON mod_rh.interview_answers FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- mod_rh.interview_questions
CREATE POLICY "Authenticated users can view interview questions" ON mod_rh.interview_questions FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "Enable access to authenticated users" ON mod_rh.interview_questions FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- mod_rh.interviews
CREATE POLICY "Enable access to authenticated users" ON mod_rh.interviews FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);
CREATE POLICY interviews_hub_isolation ON mod_rh.interviews FOR ALL TO public
  USING (((hub_company_id IN ( SELECT core_user_companies.company_id
   FROM core.core_user_companies
  WHERE (core_user_companies.user_id = auth.uid()))) OR (EXISTS ( SELECT 1
   FROM core.profiles
  WHERE ((profiles.user_id = auth.uid()) AND (profiles.role = ANY (ARRAY['superadmin'::core_user_role, 'admin'::core_user_role])))))));

-- mod_rh.payslip_events
CREATE POLICY payslip_events_select ON mod_rh.payslip_events FOR SELECT TO authenticated
  USING ((( SELECT mod_rh.rh_can_manage(payslip_events.hub_company_id) AS rh_can_manage) OR (employee_id IN ( SELECT mod_rh.rh_my_employee_ids() AS rh_my_employee_ids))));

-- mod_rh.payslips
CREATE POLICY payslips_select ON mod_rh.payslips FOR SELECT TO authenticated
  USING ((( SELECT mod_rh.rh_can_manage(payslips.hub_company_id) AS rh_can_manage) OR ((status <> 'cancelled'::text) AND (employee_id IN ( SELECT mod_rh.rh_my_employee_ids() AS rh_my_employee_ids)))));

-- mod_rh.time_punches
CREATE POLICY time_punches_select ON mod_rh.time_punches FOR SELECT TO authenticated
  USING ((( SELECT mod_rh.rh_can_manage(time_punches.hub_company_id) AS rh_can_manage) OR (employee_id IN ( SELECT mod_rh.rh_my_employee_ids() AS rh_my_employee_ids))));

-- mod_rh.time_tracking
CREATE POLICY "Enable access to authenticated users" ON mod_rh.time_tracking FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);
CREATE POLICY time_tracking_hub_isolation ON mod_rh.time_tracking FOR ALL TO public
  USING (((hub_company_id IN ( SELECT core_user_companies.company_id
   FROM core.core_user_companies
  WHERE (core_user_companies.user_id = auth.uid()))) OR (EXISTS ( SELECT 1
   FROM core.profiles
  WHERE ((profiles.user_id = auth.uid()) AND (profiles.role = ANY (ARRAY['superadmin'::core_user_role, 'admin'::core_user_role])))))));

-- mod_rh.work_schedules
CREATE POLICY work_schedules_delete ON mod_rh.work_schedules FOR DELETE TO authenticated
  USING (( SELECT mod_rh.rh_can_manage(work_schedules.hub_company_id) AS rh_can_manage));
CREATE POLICY work_schedules_insert ON mod_rh.work_schedules FOR INSERT TO authenticated
  WITH CHECK (( SELECT mod_rh.rh_can_manage(work_schedules.hub_company_id) AS rh_can_manage));
CREATE POLICY work_schedules_select ON mod_rh.work_schedules FOR SELECT TO authenticated
  USING (( SELECT mod_rh.rh_is_company_member(work_schedules.hub_company_id) AS rh_is_company_member));
CREATE POLICY work_schedules_update ON mod_rh.work_schedules FOR UPDATE TO authenticated
  USING (( SELECT mod_rh.rh_can_manage(work_schedules.hub_company_id) AS rh_can_manage))
  WITH CHECK (( SELECT mod_rh.rh_can_manage(work_schedules.hub_company_id) AS rh_can_manage));


-- ============================================================================
-- 7. VIEWS PÚBLICAS (é por elas que o aplicativo acessa o RH)
-- ============================================================================

CREATE VIEW public.vw_mod_rh_batidas_ponto WITH (security_invoker=on) AS
 SELECT id,
    employee_id,
    hub_company_id,
    punch_date,
    punch_type,
    punched_at,
    source,
    device,
    match_distance,
    photo_path,
    latitude,
    longitude,
    accuracy_m,
    created_by,
    created_at
   FROM mod_rh.time_punches;

CREATE VIEW public.vw_mod_rh_candidatos WITH (security_invoker=on) AS
 SELECT id,
    name,
    email,
    phone,
    position_applied,
    experience_years,
    education_level,
    skills,
    resume_url,
    linkedin_profile,
    classification,
    classification_score,
    status,
    source,
    created_by,
    created_at,
    updated_at,
    resume_file_url,
    hub_company_id
   FROM mod_rh.candidates;

CREATE VIEW public.vw_mod_rh_controle_ponto WITH (security_invoker=on) AS
 SELECT id,
    user_id,
    date,
    check_in_time,
    check_out_time,
    break_start_time,
    break_end_time,
    total_hours,
    overtime_hours,
    status,
    notes,
    created_at,
    hub_company_id
   FROM mod_rh.time_tracking;

CREATE VIEW public.vw_mod_rh_entrevistas WITH (security_invoker=on) AS
 SELECT id,
    candidate_id,
    interviewer_id,
    interview_type,
    scheduled_date,
    duration_minutes,
    status,
    location,
    meeting_link,
    notes,
    score,
    approved,
    created_at,
    updated_at,
    hub_company_id
   FROM mod_rh.interviews;

CREATE VIEW public.vw_mod_rh_funcionarios WITH (security_invoker=on) AS
 SELECT id,
    user_id,
    name,
    email,
    cpf,
    phone,
    birth_date,
    address,
    "position",
    department,
    salary,
    hire_date,
    role,
    is_archived,
    created_at,
    updated_at,
    hub_company_id
   FROM mod_rh.employees;

CREATE VIEW public.vw_mod_rh_holerite_eventos WITH (security_invoker=on) AS
 SELECT id,
    payslip_id,
    hub_company_id,
    employee_id,
    event_type,
    actor_user_id,
    actor_name,
    actor_role,
    message,
    ip,
    user_agent,
    created_at
   FROM mod_rh.payslip_events;

CREATE VIEW public.vw_mod_rh_holerites WITH (security_invoker=on) AS
 SELECT p.id,
    p.hub_company_id,
    p.employee_id,
    e.name AS employee_name,
    p.reference_month,
    p.kind,
    p.file_path,
    p.file_name,
    p.file_sha256,
    p.file_size,
    p.notes,
    p.status,
    p.replaces_id,
    p.uploaded_by,
    p.uploaded_by_name,
    p.viewed_at,
    p.contested_at,
    p.signed_at,
    p.signature,
    p.cancel_reason,
    p.created_at,
    p.updated_at
   FROM mod_rh.payslips p
     JOIN mod_rh.employees e ON e.id = p.employee_id;

CREATE VIEW public.vw_mod_rh_jornadas WITH (security_invoker=on) AS
 SELECT employee_id,
    hub_company_id,
    daily_hours,
    start_time,
    late_tolerance_min,
    created_at,
    updated_at
   FROM mod_rh.work_schedules;

CREATE VIEW public.vw_mod_rh_ponto_diario WITH (security_invoker=on) AS
 SELECT id,
    employee_id,
    user_id,
    date,
    check_in_time,
    check_out_time,
    break_start_time,
    break_end_time,
    total_hours,
    overtime_hours,
    status,
    notes,
    source,
    edited_by,
    edited_at,
    edit_reason,
    created_at,
    hub_company_id
   FROM mod_rh.time_tracking;

CREATE VIEW public.vw_mod_rh_rostos WITH (security_invoker=on) AS
 SELECT employee_id,
    hub_company_id,
    consent_accepted_at,
    updated_at
   FROM mod_rh.face_enrollments;


-- ============================================================================
-- 8. REGRAS INSTEAD OF DAS VIEWS (permitem gravar pelas views)
-- ============================================================================

-- public.vw_mod_rh_candidatos
CREATE RULE rule_vw_mod_rh_candidatos_insert AS
    ON INSERT TO public.vw_mod_rh_candidatos DO INSTEAD  INSERT INTO mod_rh.candidates (id, name, email, phone, position_applied, experience_years, education_level, skills, resume_url, linkedin_profile, classification, classification_score, status, source, created_by, created_at, updated_at, resume_file_url, hub_company_id)
  VALUES (new.id, new.name, new.email, new.phone, new.position_applied, new.experience_years, new.education_level, new.skills, new.resume_url, new.linkedin_profile, new.classification, new.classification_score, new.status, new.source, new.created_by, new.created_at, new.updated_at, new.resume_file_url, new.hub_company_id)
  RETURNING candidates.id,
    candidates.name,
    candidates.email,
    candidates.phone,
    candidates.position_applied,
    candidates.experience_years,
    candidates.education_level,
    candidates.skills,
    candidates.resume_url,
    candidates.linkedin_profile,
    candidates.classification,
    candidates.classification_score,
    candidates.status,
    candidates.source,
    candidates.created_by,
    candidates.created_at,
    candidates.updated_at,
    candidates.resume_file_url,
    candidates.hub_company_id;
CREATE RULE rule_vw_mod_rh_candidatos_update AS
    ON UPDATE TO public.vw_mod_rh_candidatos DO INSTEAD  UPDATE mod_rh.candidates SET name = new.name, email = new.email, phone = new.phone, position_applied = new.position_applied, experience_years = new.experience_years, education_level = new.education_level, skills = new.skills, resume_url = new.resume_url, linkedin_profile = new.linkedin_profile, classification = new.classification, classification_score = new.classification_score, status = new.status, source = new.source, resume_file_url = new.resume_file_url, updated_at = now()
  WHERE (candidates.id = old.id)
  RETURNING candidates.id,
    candidates.name,
    candidates.email,
    candidates.phone,
    candidates.position_applied,
    candidates.experience_years,
    candidates.education_level,
    candidates.skills,
    candidates.resume_url,
    candidates.linkedin_profile,
    candidates.classification,
    candidates.classification_score,
    candidates.status,
    candidates.source,
    candidates.created_by,
    candidates.created_at,
    candidates.updated_at,
    candidates.resume_file_url,
    candidates.hub_company_id;

-- public.vw_mod_rh_controle_ponto
CREATE RULE rule_vw_mod_rh_controle_ponto_insert AS
    ON INSERT TO public.vw_mod_rh_controle_ponto DO INSTEAD  INSERT INTO mod_rh.time_tracking (id, user_id, date, check_in_time, check_out_time, break_start_time, break_end_time, total_hours, overtime_hours, status, notes, created_at, hub_company_id)
  VALUES (new.id, new.user_id, new.date, new.check_in_time, new.check_out_time, new.break_start_time, new.break_end_time, new.total_hours, new.overtime_hours, new.status, new.notes, new.created_at, new.hub_company_id)
  RETURNING time_tracking.id,
    time_tracking.user_id,
    time_tracking.date,
    time_tracking.check_in_time,
    time_tracking.check_out_time,
    time_tracking.break_start_time,
    time_tracking.break_end_time,
    time_tracking.total_hours,
    time_tracking.overtime_hours,
    time_tracking.status,
    time_tracking.notes,
    time_tracking.created_at,
    time_tracking.hub_company_id;
CREATE RULE rule_vw_mod_rh_controle_ponto_update AS
    ON UPDATE TO public.vw_mod_rh_controle_ponto DO INSTEAD  UPDATE mod_rh.time_tracking SET user_id = new.user_id, date = new.date, check_in_time = new.check_in_time, check_out_time = new.check_out_time, break_start_time = new.break_start_time, break_end_time = new.break_end_time, total_hours = new.total_hours, overtime_hours = new.overtime_hours, status = new.status, notes = new.notes
  WHERE (time_tracking.id = old.id)
  RETURNING time_tracking.id,
    time_tracking.user_id,
    time_tracking.date,
    time_tracking.check_in_time,
    time_tracking.check_out_time,
    time_tracking.break_start_time,
    time_tracking.break_end_time,
    time_tracking.total_hours,
    time_tracking.overtime_hours,
    time_tracking.status,
    time_tracking.notes,
    time_tracking.created_at,
    time_tracking.hub_company_id;

-- public.vw_mod_rh_entrevistas
CREATE RULE rule_vw_mod_rh_entrevistas_insert AS
    ON INSERT TO public.vw_mod_rh_entrevistas DO INSTEAD  INSERT INTO mod_rh.interviews (id, candidate_id, interviewer_id, interview_type, scheduled_date, duration_minutes, status, location, meeting_link, notes, score, approved, created_at, updated_at, hub_company_id)
  VALUES (new.id, new.candidate_id, new.interviewer_id, new.interview_type, new.scheduled_date, new.duration_minutes, new.status, new.location, new.meeting_link, new.notes, new.score, new.approved, new.created_at, new.updated_at, new.hub_company_id)
  RETURNING interviews.id,
    interviews.candidate_id,
    interviews.interviewer_id,
    interviews.interview_type,
    interviews.scheduled_date,
    interviews.duration_minutes,
    interviews.status,
    interviews.location,
    interviews.meeting_link,
    interviews.notes,
    interviews.score,
    interviews.approved,
    interviews.created_at,
    interviews.updated_at,
    interviews.hub_company_id;
CREATE RULE rule_vw_mod_rh_entrevistas_update AS
    ON UPDATE TO public.vw_mod_rh_entrevistas DO INSTEAD  UPDATE mod_rh.interviews SET candidate_id = new.candidate_id, interviewer_id = new.interviewer_id, interview_type = new.interview_type, scheduled_date = new.scheduled_date, duration_minutes = new.duration_minutes, status = new.status, location = new.location, meeting_link = new.meeting_link, notes = new.notes, score = new.score, approved = new.approved, updated_at = now()
  WHERE (interviews.id = old.id)
  RETURNING interviews.id,
    interviews.candidate_id,
    interviews.interviewer_id,
    interviews.interview_type,
    interviews.scheduled_date,
    interviews.duration_minutes,
    interviews.status,
    interviews.location,
    interviews.meeting_link,
    interviews.notes,
    interviews.score,
    interviews.approved,
    interviews.created_at,
    interviews.updated_at,
    interviews.hub_company_id;

-- public.vw_mod_rh_funcionarios
CREATE RULE rule_vw_mod_rh_funcionarios_delete AS
    ON DELETE TO public.vw_mod_rh_funcionarios DO INSTEAD  DELETE FROM mod_rh.employees
  WHERE (employees.id = old.id)
  RETURNING employees.id,
    employees.user_id,
    employees.name,
    employees.email,
    employees.cpf,
    employees.phone,
    employees.birth_date,
    employees.address,
    employees."position",
    employees.department,
    employees.salary,
    employees.hire_date,
    employees.role,
    employees.is_archived,
    employees.created_at,
    employees.updated_at,
    employees.hub_company_id;
CREATE RULE rule_vw_mod_rh_funcionarios_insert AS
    ON INSERT TO public.vw_mod_rh_funcionarios DO INSTEAD  INSERT INTO mod_rh.employees (id, user_id, name, email, cpf, phone, birth_date, address, "position", department, salary, hire_date, role, is_archived, hub_company_id)
  VALUES (COALESCE(new.id, gen_random_uuid()), new.user_id, new.name, new.email, new.cpf, new.phone, new.birth_date, new.address, new."position", new.department, new.salary, new.hire_date, COALESCE(new.role, 'colaborador'::text), COALESCE(new.is_archived, false), new.hub_company_id)
  RETURNING employees.id,
    employees.user_id,
    employees.name,
    employees.email,
    employees.cpf,
    employees.phone,
    employees.birth_date,
    employees.address,
    employees."position",
    employees.department,
    employees.salary,
    employees.hire_date,
    employees.role,
    employees.is_archived,
    employees.created_at,
    employees.updated_at,
    employees.hub_company_id;
CREATE RULE rule_vw_mod_rh_funcionarios_update AS
    ON UPDATE TO public.vw_mod_rh_funcionarios DO INSTEAD  UPDATE mod_rh.employees SET user_id = new.user_id, name = new.name, email = new.email, cpf = new.cpf, phone = new.phone, birth_date = new.birth_date, address = new.address, "position" = new."position", department = new.department, salary = new.salary, hire_date = new.hire_date, role = new.role, is_archived = new.is_archived, hub_company_id = new.hub_company_id, updated_at = now()
  WHERE (employees.id = old.id)
  RETURNING employees.id,
    employees.user_id,
    employees.name,
    employees.email,
    employees.cpf,
    employees.phone,
    employees.birth_date,
    employees.address,
    employees."position",
    employees.department,
    employees.salary,
    employees.hire_date,
    employees.role,
    employees.is_archived,
    employees.created_at,
    employees.updated_at,
    employees.hub_company_id;


-- ============================================================================
-- 9. PERMISSÕES (GRANT) POR PAPEL DA API
-- ============================================================================


-- ============================================================================
-- 10. ARQUIVOS: BUCKETS E POLÍTICAS (storage.objects)
-- ============================================================================

-- bucket candidate-resumes: public=false, file_size_limit=(padrão do projeto), allowed_mime_types=(qualquer)
-- bucket hr-payslips: public=false, file_size_limit=5242880, allowed_mime_types=application/pdf
-- bucket hr-time-photos: public=false, file_size_limit=2097152, allowed_mime_types=image/jpeg
-- bucket resumes: public=false, file_size_limit=(padrão do projeto), allowed_mime_types=(qualquer)

CREATE POLICY "HR can delete candidate resumes" ON storage.objects FOR DELETE TO authenticated
  USING (((bucket_id = 'candidate-resumes'::text) AND (auth.uid() IN ( SELECT profiles_legacy_archive.user_id
   FROM core.profiles_legacy_archive
  WHERE ((profiles_legacy_archive.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])) AND (profiles_legacy_archive.status = 'approved'::user_status))))));

CREATE POLICY "HR can update candidate resumes" ON storage.objects FOR UPDATE TO authenticated
  USING (((bucket_id = 'candidate-resumes'::text) AND (auth.uid() IN ( SELECT profiles_legacy_archive.user_id
   FROM core.profiles_legacy_archive
  WHERE ((profiles_legacy_archive.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])) AND (profiles_legacy_archive.status = 'approved'::user_status))))));

CREATE POLICY "HR can upload candidate resumes" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (((bucket_id = 'candidate-resumes'::text) AND (auth.uid() IN ( SELECT profiles_legacy_archive.user_id
   FROM core.profiles_legacy_archive
  WHERE ((profiles_legacy_archive.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])) AND (profiles_legacy_archive.status = 'approved'::user_status))))));

CREATE POLICY "HR can view candidate resumes from their company" ON storage.objects FOR SELECT TO authenticated
  USING (((bucket_id = 'candidate-resumes'::text) AND (auth.uid() IN ( SELECT profiles_legacy_archive.user_id
   FROM core.profiles_legacy_archive
  WHERE ((profiles_legacy_archive.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])) AND (profiles_legacy_archive.status = 'approved'::user_status))))));

CREATE POLICY hr_payslips_manager_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (((bucket_id = 'hr-payslips'::text) AND (owner = ( SELECT auth.uid() AS uid)) AND ( SELECT mod_rh.rh_can_manage(((storage.foldername(objects.name))[1])::uuid) AS rh_can_manage)));

CREATE POLICY hr_payslips_read ON storage.objects FOR SELECT TO authenticated
  USING (((bucket_id = 'hr-payslips'::text) AND (( SELECT mod_rh.rh_can_manage(((storage.foldername(objects.name))[1])::uuid) AS rh_can_manage) OR (((storage.foldername(name))[2])::uuid IN ( SELECT mod_rh.rh_my_employee_ids() AS rh_my_employee_ids)))));

CREATE POLICY hr_time_photos_managers_read ON storage.objects FOR SELECT TO authenticated
  USING (((bucket_id = 'hr-time-photos'::text) AND ( SELECT mod_rh.rh_can_manage(((storage.foldername(objects.name))[1])::uuid) AS rh_can_manage)));

CREATE POLICY resumes_delete_owner_or_hr ON storage.objects FOR DELETE TO authenticated
  USING (((bucket_id = 'resumes'::text) AND ((owner = auth.uid()) OR (auth.uid() IN ( SELECT p.user_id
   FROM core.profiles_legacy_archive p
  WHERE ((p.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])) AND (p.status = 'approved'::user_status)))))));

CREATE POLICY resumes_insert_owner_or_hr ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (((bucket_id = 'resumes'::text) AND ((owner = auth.uid()) OR (auth.uid() IN ( SELECT p.user_id
   FROM core.profiles_legacy_archive p
  WHERE ((p.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])) AND (p.status = 'approved'::user_status)))))));

CREATE POLICY resumes_select_owner_or_hr ON storage.objects FOR SELECT TO authenticated
  USING (((bucket_id = 'resumes'::text) AND ((owner = auth.uid()) OR (auth.uid() IN ( SELECT p.user_id
   FROM core.profiles_legacy_archive p
  WHERE ((p.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])) AND (p.status = 'approved'::user_status)))))));

CREATE POLICY resumes_update_owner_or_hr ON storage.objects FOR UPDATE TO authenticated
  USING (((bucket_id = 'resumes'::text) AND ((owner = auth.uid()) OR (auth.uid() IN ( SELECT p.user_id
   FROM core.profiles_legacy_archive p
  WHERE ((p.role = ANY (ARRAY['gerente_rh'::user_role, 'gerente_geral'::user_role, 'admin_grupo'::user_role, 'superadmin'::user_role])) AND (p.status = 'approved'::user_status)))))));
