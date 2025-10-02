-- Reverter política problemática que causa recursão infinita
DROP POLICY IF EXISTS "Users can view profiles based on role" ON public.profiles;

-- Criar função security definer para verificar se usuário pode ver perfis
CREATE OR REPLACE FUNCTION public.can_view_profile(_profile_user_id uuid, _profile_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    auth.uid() = _profile_user_id  -- Próprio perfil
    OR 
    public.is_admin_user_v2()  -- Admins
    OR
    EXISTS (  -- Gerentes da mesma empresa
      SELECT 1 FROM public.user_roles ur
      JOIN public.profiles p ON p.user_id = ur.user_id
      WHERE ur.user_id = auth.uid()
      AND p.company_id = _profile_company_id
      AND ur.role IN ('gerente_rh', 'gerente_geral')
      AND p.status = 'approved'
    );
$$;

-- Criar política usando a função security definer
CREATE POLICY "Users can view profiles based on role" 
ON public.profiles 
FOR SELECT 
USING (
  public.can_view_profile(user_id, company_id)
);