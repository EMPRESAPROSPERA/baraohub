
CREATE OR REPLACE FUNCTION public.get_my_must_change_password()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, core
AS $$
  SELECT COALESCE(
    (SELECT must_change_password FROM core.profiles WHERE user_id = auth.uid()),
    false
  );
$$;

REVOKE ALL ON FUNCTION public.get_my_must_change_password() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_must_change_password() TO authenticated;
