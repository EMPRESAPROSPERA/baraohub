
CREATE OR REPLACE FUNCTION public.clear_my_must_change_password()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  UPDATE core.profiles
    SET must_change_password = false
    WHERE user_id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.clear_my_must_change_password() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.clear_my_must_change_password() TO authenticated;
