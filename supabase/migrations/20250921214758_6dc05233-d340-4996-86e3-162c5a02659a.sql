-- Add superadmin role to user_role enum and setup superadmin user

-- 1. Add superadmin to the user_role enum
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'superadmin';

-- 2. Create a security definer function to get user's role (avoiding RLS recursion)
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE SQL SECURITY DEFINER STABLE SET search_path = public;

-- 3. Create a function to check if user can manage roles
CREATE OR REPLACE FUNCTION public.can_manage_user_roles()
RETURNS BOOLEAN AS $$
  SELECT CASE 
    WHEN public.get_current_user_role() = 'superadmin' THEN true
    WHEN public.get_current_user_role() = 'admin_grupo' THEN true
    ELSE false
  END;
$$ LANGUAGE SQL SECURITY DEFINER STABLE SET search_path = public;

-- 4. Add RLS policy for superadmin/admin to view all profiles
CREATE POLICY "Superadmin and admins can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    public.get_current_user_role() = 'superadmin' OR 
    public.get_current_user_role() = 'admin_grupo' OR
    auth.uid() = user_id
  );

-- 5. Add RLS policy for superadmin/admin to update roles
CREATE POLICY "Superadmin and admins can update profiles"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (
    public.get_current_user_role() = 'superadmin' OR 
    public.get_current_user_role() = 'admin_grupo' OR
    auth.uid() = user_id
  )
  WITH CHECK (
    -- Only superadmin can assign superadmin role and only to gutorazevedo@gmail.com
    CASE 
      WHEN NEW.role = 'superadmin' THEN 
        public.get_current_user_role() = 'superadmin' AND NEW.email = 'gutorazevedo@gmail.com'
      ELSE 
        public.get_current_user_role() = 'superadmin' OR 
        public.get_current_user_role() = 'admin_grupo' OR
        auth.uid() = user_id
    END
  );

-- 6. Set gutorazevedo@gmail.com as superadmin if user exists
UPDATE public.profiles 
SET role = 'superadmin', status = 'approved'
WHERE email = 'gutorazevedo@gmail.com';

-- 7. Create function to get all user roles for dropdown
CREATE OR REPLACE FUNCTION public.get_user_roles()
RETURNS TABLE(role_value user_role, role_label TEXT) AS $$
BEGIN
  RETURN QUERY SELECT 
    unnest(ARRAY['colaborador', 'gerente_logistica', 'gerente_producao', 'gerente_marketing', 'gerente_financeiro', 'gerente_comercial', 'gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin']::user_role[]) as role_value,
    unnest(ARRAY['Colaborador', 'Gerente de Logística', 'Gerente de Produção', 'Gerente de Marketing', 'Gerente Financeiro', 'Gerente Comercial', 'Gerente de RH', 'Gerente Geral', 'Admin do Grupo', 'Super Admin']::TEXT[]) as role_label;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;