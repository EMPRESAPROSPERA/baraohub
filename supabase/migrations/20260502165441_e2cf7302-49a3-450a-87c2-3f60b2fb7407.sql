DROP RULE IF EXISTS rule_vw_mod_rh_funcionarios_insert ON public.vw_mod_rh_funcionarios;
DROP RULE IF EXISTS vw_mod_rh_funcionarios_insert ON public.vw_mod_rh_funcionarios;

CREATE RULE rule_vw_mod_rh_funcionarios_insert AS
ON INSERT TO public.vw_mod_rh_funcionarios
DO INSTEAD
INSERT INTO mod_rh.employees (
  id, user_id, name, email, cpf, phone, birth_date, address,
  "position", department, salary, hire_date, role, is_archived, hub_company_id
) VALUES (
  COALESCE(NEW.id, gen_random_uuid()),
  NEW.user_id, NEW.name, NEW.email, NEW.cpf, NEW.phone, NEW.birth_date,
  NEW.address, NEW."position", NEW.department, NEW.salary, NEW.hire_date,
  COALESCE(NEW.role, 'colaborador'), COALESCE(NEW.is_archived, false),
  NEW.hub_company_id
)
RETURNING
  mod_rh.employees.id,
  mod_rh.employees.user_id,
  mod_rh.employees.name,
  mod_rh.employees.email,
  mod_rh.employees.cpf,
  mod_rh.employees.phone,
  mod_rh.employees.birth_date,
  mod_rh.employees.address,
  mod_rh.employees."position",
  mod_rh.employees.department,
  mod_rh.employees.salary,
  mod_rh.employees.hire_date,
  mod_rh.employees.role,
  mod_rh.employees.is_archived,
  mod_rh.employees.created_at,
  mod_rh.employees.updated_at,
  mod_rh.employees.hub_company_id;