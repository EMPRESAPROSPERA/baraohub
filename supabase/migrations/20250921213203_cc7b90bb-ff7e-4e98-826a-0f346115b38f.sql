-- Fix RLS recursion on profiles and backfill missing profiles

-- 1) Drop recursive admin policies on profiles that reference profiles again (causing infinite recursion)
DROP POLICY IF EXISTS "Admins podem criar e atualizar perfis" ON public.profiles;
DROP POLICY IF EXISTS "Admins podem ver todos os perfis" ON public.profiles;

-- Keep existing per-user policies if they exist; otherwise recreate minimal safe ones
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Usuários podem ver seu próprio perfil'
  ) THEN
    CREATE POLICY "Usuários podem ver seu próprio perfil"
      ON public.profiles
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Usuários podem atualizar seu próprio perfil'
  ) THEN
    CREATE POLICY "Usuários podem atualizar seu próprio perfil"
      ON public.profiles
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 2) Backfill: create profiles for existing auth.users missing a row
INSERT INTO public.profiles (user_id, email, name, role, status)
SELECT 
  u.id,
  u.email,
  COALESCE(u.raw_user_meta_data->>'name', u.email) AS name,
  'colaborador'::user_role,
  'approved'::user_status
FROM auth.users u
LEFT JOIN public.profiles p ON p.user_id = u.id
WHERE p.user_id IS NULL;

-- Note: Trigger to auto-insert profiles on new signups was created previously.
-- This migration focuses on removing recursive policies and ensuring existing users have a profile row.