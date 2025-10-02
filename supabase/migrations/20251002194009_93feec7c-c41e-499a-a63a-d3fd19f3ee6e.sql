-- Drop política restritiva
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

-- Criar nova política que permite:
-- 1. Ver próprio perfil
-- 2. Admins verem todos
-- 3. Gerentes de RH e Gerais verem funcionários da mesma empresa
CREATE POLICY "Users can view profiles based on role" 
ON public.profiles 
FOR SELECT 
USING (
  auth.uid() = user_id  -- Próprio perfil
  OR 
  is_admin_user_v2()  -- Admins veem todos
  OR
  EXISTS (  -- Gerentes veem funcionários da mesma empresa
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = auth.uid()
    AND p.company_id = profiles.company_id
    AND p.role IN ('gerente_rh', 'gerente_geral')
    AND p.status = 'approved'
  )
);