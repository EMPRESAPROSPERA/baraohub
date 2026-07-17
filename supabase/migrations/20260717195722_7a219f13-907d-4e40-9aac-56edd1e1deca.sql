CREATE VIEW public.user_roles WITH (security_invoker = on) AS
SELECT id, user_id, role, role_name, created_at, updated_at
FROM core.user_roles_legacy;

GRANT SELECT ON public.user_roles TO authenticated, service_role;