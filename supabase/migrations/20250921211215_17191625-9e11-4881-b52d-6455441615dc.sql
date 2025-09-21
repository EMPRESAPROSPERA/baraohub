-- Ensure the profile is created automatically on signup with proper privileges
-- Recreate the function with SECURITY DEFINER and create the trigger on auth.users

-- 1) Create or replace the function that inserts into public.profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert a profile row for the newly created auth user
  INSERT INTO public.profiles (user_id, email, name, role, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'name', NEW.email),
    'colaborador',
    'pending'
  );
  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    -- If a profile already exists, do nothing
    RETURN NEW;
END;
$$;

-- Make sure the function owner is postgres so RLS is bypassed during trigger execution
ALTER FUNCTION public.handle_new_user() OWNER TO postgres;

-- 2) Create (or recreate) the trigger on auth.users to call the function after a user signs up
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
