-- Fix: allow UPDATE/INSERT/DELETE with RETURNING on view vw_mod_rh_funcionarios
-- Root cause: PostgREST uses UPDATE ... RETURNING, but current rules lack RETURNING.

DROP RULE IF EXISTS vw_mod_rh_funcionarios_insert ON public.vw_mod_rh_funcionarios;
DROP RULE IF EXISTS vw_mod_rh_funcionarios_update ON public.vw_mod_rh_funcionarios;
DROP RULE IF EXISTS vw_mod_rh_funcionarios_delete ON public.vw_mod_rh_funcionarios;

CREATE RULE vw_mod_rh_funcionarios_insert AS
ON INSERT TO public.vw_mod_rh_funcionarios
DO INSTEAD
  INSERT INTO mod_rh.employees (
    id,
    company_id,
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
    hub_company_id
  )
  VALUES (
    COALESCE(NEW.id, gen_random_uuid()),
    NEW.company_id,
    NEW.user_id,
    NEW.name,
    NEW.email,
    NEW.cpf,
    NEW.phone,
    NEW.birth_date,
    NEW.address,
    NEW."position",
    NEW.department,
    NEW.salary,
    NEW.hire_date,
    NEW.role,
    COALESCE(NEW.is_archived, false),
    NEW.hub_company_id
  )
  RETURNING *;

CREATE RULE vw_mod_rh_funcionarios_update AS
ON UPDATE TO public.vw_mod_rh_funcionarios
DO INSTEAD
  UPDATE mod_rh.employees
  SET
    name = NEW.name,
    email = NEW.email,
    cpf = NEW.cpf,
    phone = NEW.phone,
    birth_date = NEW.birth_date,
    address = NEW.address,
    "position" = NEW."position",
    department = NEW.department,
    salary = NEW.salary,
    hire_date = NEW.hire_date,
    role = NEW.role,
    is_archived = NEW.is_archived,
    updated_at = now()
  WHERE employees.id = OLD.id
  RETURNING *;

CREATE RULE vw_mod_rh_funcionarios_delete AS
ON DELETE TO public.vw_mod_rh_funcionarios
DO INSTEAD
  DELETE FROM mod_rh.employees
  WHERE employees.id = OLD.id
  RETURNING *;
