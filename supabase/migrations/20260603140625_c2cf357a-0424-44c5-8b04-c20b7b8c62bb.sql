-- Sprint 1: RPC leve para resolver status/role do usuário sem passar por view com risco de RLS recursiva
CREATE OR REPLACE FUNCTION public.get_my_profile_status()
RETURNS TABLE (status text, role text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT p.status::text, p.role::text
  FROM core.profiles p
  WHERE p.user_id = auth.uid()
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_my_profile_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_profile_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_profile_status() TO service_role;