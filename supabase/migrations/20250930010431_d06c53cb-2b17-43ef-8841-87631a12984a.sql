-- Remover política restritiva atual
DROP POLICY IF EXISTS "Users can access profiles from their company" ON public.profiles;

-- Criar nova política que permite superadmins acessarem todos os perfis
CREATE POLICY "Superadmins can view all profiles, others only from their company" 
ON public.profiles 
FOR ALL 
USING (
  -- Superadmins podem ver todos os perfis
  (SELECT role FROM public.profiles WHERE user_id = auth.uid()) = 'superadmin'
  OR
  -- Admin_grupo pode ver todos os perfis
  (SELECT role FROM public.profiles WHERE user_id = auth.uid()) = 'admin_grupo'
  OR
  -- Outros usuários só podem ver perfis da própria empresa
  (company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  ))
)
WITH CHECK (
  -- Para inserção/atualização: superadmins podem modificar qualquer perfil
  (SELECT role FROM public.profiles WHERE user_id = auth.uid()) = 'superadmin'
  OR
  -- Admin_grupo pode modificar qualquer perfil
  (SELECT role FROM public.profiles WHERE user_id = auth.uid()) = 'admin_grupo'
  OR
  -- Outros usuários só podem modificar perfis da própria empresa
  (company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  ))
);