-- Remover policies recursivas que causam erro de recursão infinita
DROP POLICY IF EXISTS "Superadmins can view all profiles, others only from their compa" ON public.profiles;
DROP POLICY IF EXISTS "Users can view profiles from their company" ON public.profiles;
DROP POLICY IF EXISTS "Superadmin and admins can update profiles" ON public.profiles;
DROP POLICY IF EXISTS "Usuários podem atualizar seu próprio perfil" ON public.profiles;

-- Verificar se as policies seguras existem, senão criar
DO $$
BEGIN
    -- Policy para usuários verem próprio perfil
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Users can view own profile') THEN
        EXECUTE 'CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id)';
    END IF;
    
    -- Policy para admins verem todos os perfis
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Admins can view all profiles') THEN
        EXECUTE 'CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.is_admin_user_v2())';
    END IF;
    
    -- Policy para usuários atualizarem próprio perfil
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Users can update own profile') THEN
        EXECUTE 'CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)';
    END IF;
    
    -- Policy para admins atualizarem todos os perfis
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Admins can update all profiles') THEN
        EXECUTE 'CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (public.is_admin_user_v2()) WITH CHECK (public.is_admin_user_v2())';
    END IF;
    
    -- Policy para admins inserirem perfis
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Admins can insert profiles') THEN
        EXECUTE 'CREATE POLICY "Admins can insert profiles" ON public.profiles FOR INSERT WITH CHECK (public.is_admin_user_v2())';
    END IF;
END
$$;