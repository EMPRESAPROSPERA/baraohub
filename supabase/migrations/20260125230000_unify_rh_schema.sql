-- Migration: Unify RH Schema (Replace Public Tables with Views)
-- Mapping public (PT) -> mod_rh (EN)

-- 1. mod_rh_funcionarios -> mod_rh.employees
DROP TABLE IF EXISTS public.mod_rh_funcionarios CASCADE;
CREATE OR REPLACE VIEW public.mod_rh_funcionarios AS 
SELECT * FROM mod_rh.employees;

-- 2. mod_rh_candidatos -> mod_rh.candidates
DROP TABLE IF EXISTS public.mod_rh_candidatos CASCADE;
CREATE OR REPLACE VIEW public.mod_rh_candidatos AS 
SELECT * FROM mod_rh.candidates;

-- 3. mod_rh_entrevistas -> mod_rh.interviews
DROP TABLE IF EXISTS public.mod_rh_entrevistas CASCADE;
CREATE OR REPLACE VIEW public.mod_rh_entrevistas AS 
SELECT * FROM mod_rh.interviews;

-- 4. mod_rh_historico_funcionario -> mod_rh.employee_history
DROP TABLE IF EXISTS public.mod_rh_historico_funcionario CASCADE;
CREATE OR REPLACE VIEW public.mod_rh_historico_funcionario AS 
SELECT * FROM mod_rh.employee_history;

-- 5. mod_rh_controle_ponto -> mod_rh.time_tracking
DROP TABLE IF EXISTS public.mod_rh_controle_ponto CASCADE;
CREATE OR REPLACE VIEW public.mod_rh_controle_ponto AS 
SELECT * FROM mod_rh.time_tracking;

-- Grant permissions to ensure accessibility
GRANT USAGE On SCHEMA mod_rh TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA mod_rh TO authenticated;
GRANT SELECT ON public.mod_rh_funcionarios TO authenticated;
GRANT SELECT ON public.mod_rh_candidatos TO authenticated;
GRANT SELECT ON public.mod_rh_entrevistas TO authenticated;
GRANT SELECT ON public.mod_rh_historico_funcionario TO authenticated;
GRANT SELECT ON public.mod_rh_controle_ponto TO authenticated;
