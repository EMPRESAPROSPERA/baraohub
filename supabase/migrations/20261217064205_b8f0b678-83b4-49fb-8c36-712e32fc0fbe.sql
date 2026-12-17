ALTER FUNCTION public.rh_can_manage(uuid) SET SCHEMA mod_rh;
ALTER FUNCTION public.rh_is_company_member(uuid) SET SCHEMA mod_rh;
ALTER FUNCTION public.rh_my_employee_ids() SET SCHEMA mod_rh;
CREATE INDEX face_enrollments_company_idx ON mod_rh.face_enrollments (hub_company_id);
CREATE INDEX work_schedules_company_idx ON mod_rh.work_schedules (hub_company_id);