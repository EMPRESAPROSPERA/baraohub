
-- ============================================================================
-- MIGRATION: Views Públicas - Módulo RH (Madeiras)
-- Tabelas base: mod_rh.employees, time_tracking, candidates, interviews,
--               employee_history
-- ============================================================================

-- 1. vw_mod_rh_funcionarios (employees)
CREATE OR REPLACE VIEW public.vw_mod_rh_funcionarios
WITH (security_invoker = on)
AS SELECT * FROM mod_rh.employees;

-- 2. vw_mod_rh_controle_ponto (time_tracking)
CREATE OR REPLACE VIEW public.vw_mod_rh_controle_ponto
WITH (security_invoker = on)
AS SELECT * FROM mod_rh.time_tracking;

-- 3. vw_mod_rh_candidatos (candidates)
CREATE OR REPLACE VIEW public.vw_mod_rh_candidatos
WITH (security_invoker = on)
AS SELECT * FROM mod_rh.candidates;

-- 4. vw_mod_rh_entrevistas (interviews)
CREATE OR REPLACE VIEW public.vw_mod_rh_entrevistas
WITH (security_invoker = on)
AS SELECT * FROM mod_rh.interviews;

-- 5. vw_mod_rh_historico_funcionario (employee_history)
CREATE OR REPLACE VIEW public.vw_mod_rh_historico_funcionario
WITH (security_invoker = on)
AS SELECT * FROM mod_rh.employee_history;

-- ============================================================================
-- INSTEAD OF rules para DML
-- ============================================================================

-- employees INSERT
CREATE OR REPLACE RULE rule_vw_mod_rh_funcionarios_insert AS
ON INSERT TO public.vw_mod_rh_funcionarios
DO INSTEAD
INSERT INTO mod_rh.employees VALUES (NEW.*)
RETURNING *;

-- employees UPDATE
CREATE OR REPLACE RULE rule_vw_mod_rh_funcionarios_update AS
ON UPDATE TO public.vw_mod_rh_funcionarios
DO INSTEAD
UPDATE mod_rh.employees SET
  user_id = NEW.user_id,
  name = NEW.name,
  email = NEW.email,
  cpf = NEW.cpf,
  phone = NEW.phone,
  birth_date = NEW.birth_date,
  address = NEW.address,
  position = NEW.position,
  department = NEW.department,
  salary = NEW.salary,
  hire_date = NEW.hire_date,
  role = NEW.role,
  is_archived = NEW.is_archived,
  hub_company_id = NEW.hub_company_id,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- employees DELETE
CREATE OR REPLACE RULE rule_vw_mod_rh_funcionarios_delete AS
ON DELETE TO public.vw_mod_rh_funcionarios
DO INSTEAD
DELETE FROM mod_rh.employees WHERE id = OLD.id
RETURNING *;

-- time_tracking INSERT
CREATE OR REPLACE RULE rule_vw_mod_rh_controle_ponto_insert AS
ON INSERT TO public.vw_mod_rh_controle_ponto
DO INSTEAD
INSERT INTO mod_rh.time_tracking VALUES (NEW.*)
RETURNING *;

-- time_tracking UPDATE
CREATE OR REPLACE RULE rule_vw_mod_rh_controle_ponto_update AS
ON UPDATE TO public.vw_mod_rh_controle_ponto
DO INSTEAD
UPDATE mod_rh.time_tracking SET
  user_id = NEW.user_id,
  date = NEW.date,
  check_in_time = NEW.check_in_time,
  check_out_time = NEW.check_out_time,
  break_start_time = NEW.break_start_time,
  break_end_time = NEW.break_end_time,
  total_hours = NEW.total_hours,
  overtime_hours = NEW.overtime_hours,
  status = NEW.status,
  notes = NEW.notes
WHERE id = OLD.id
RETURNING *;

-- candidates INSERT
CREATE OR REPLACE RULE rule_vw_mod_rh_candidatos_insert AS
ON INSERT TO public.vw_mod_rh_candidatos
DO INSTEAD
INSERT INTO mod_rh.candidates VALUES (NEW.*)
RETURNING *;

-- candidates UPDATE
CREATE OR REPLACE RULE rule_vw_mod_rh_candidatos_update AS
ON UPDATE TO public.vw_mod_rh_candidatos
DO INSTEAD
UPDATE mod_rh.candidates SET
  name = NEW.name,
  email = NEW.email,
  phone = NEW.phone,
  position_applied = NEW.position_applied,
  experience_years = NEW.experience_years,
  education_level = NEW.education_level,
  skills = NEW.skills,
  resume_url = NEW.resume_url,
  linkedin_profile = NEW.linkedin_profile,
  classification = NEW.classification,
  classification_score = NEW.classification_score,
  status = NEW.status,
  source = NEW.source,
  resume_file_url = NEW.resume_file_url,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- interviews INSERT
CREATE OR REPLACE RULE rule_vw_mod_rh_entrevistas_insert AS
ON INSERT TO public.vw_mod_rh_entrevistas
DO INSTEAD
INSERT INTO mod_rh.interviews VALUES (NEW.*)
RETURNING *;

-- interviews UPDATE
CREATE OR REPLACE RULE rule_vw_mod_rh_entrevistas_update AS
ON UPDATE TO public.vw_mod_rh_entrevistas
DO INSTEAD
UPDATE mod_rh.interviews SET
  candidate_id = NEW.candidate_id,
  interviewer_id = NEW.interviewer_id,
  interview_type = NEW.interview_type,
  scheduled_date = NEW.scheduled_date,
  duration_minutes = NEW.duration_minutes,
  status = NEW.status,
  location = NEW.location,
  meeting_link = NEW.meeting_link,
  notes = NEW.notes,
  score = NEW.score,
  approved = NEW.approved,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- employee_history INSERT
CREATE OR REPLACE RULE rule_vw_mod_rh_historico_funcionario_insert AS
ON INSERT TO public.vw_mod_rh_historico_funcionario
DO INSTEAD
INSERT INTO mod_rh.employee_history VALUES (NEW.*)
RETURNING *;

-- employee_history UPDATE
CREATE OR REPLACE RULE rule_vw_mod_rh_historico_funcionario_update AS
ON UPDATE TO public.vw_mod_rh_historico_funcionario
DO INSTEAD
UPDATE mod_rh.employee_history SET
  entry_type = NEW.entry_type,
  title = NEW.title,
  description = NEW.description,
  severity = NEW.severity,
  event_date = NEW.event_date,
  attachments = NEW.attachments,
  metadata = NEW.metadata,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- employee_history DELETE
CREATE OR REPLACE RULE rule_vw_mod_rh_historico_funcionario_delete AS
ON DELETE TO public.vw_mod_rh_historico_funcionario
DO INSTEAD
DELETE FROM mod_rh.employee_history WHERE id = OLD.id
RETURNING *;
