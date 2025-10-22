-- Criar função para verificar se usuário é gerente (usando user_roles table)
CREATE OR REPLACE FUNCTION public.is_manager_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON ur.user_id = p.user_id
    WHERE ur.user_id = auth.uid()
      AND p.status = 'approved'
      AND (
        ur.role::text LIKE 'gerente_%'
        OR ur.role IN ('admin_grupo', 'superadmin')
      )
  );
$$;

-- Remover policies antigas de INSERT e UPDATE
DROP POLICY IF EXISTS "HR and managers can create employees for their company" ON public.hr_employees;
DROP POLICY IF EXISTS "HR and managers can update employees from their company" ON public.hr_employees;

-- Criar nova policy de INSERT para gerentes
CREATE POLICY "Managers can create employees for their company"
ON public.hr_employees
FOR INSERT
TO authenticated
WITH CHECK (
  company_id IN (
    SELECT company_id
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND status = 'approved'
  )
  AND is_manager_user()
);

-- Criar nova policy de UPDATE para gerentes
CREATE POLICY "Managers can update employees from their company"
ON public.hr_employees
FOR UPDATE
TO authenticated
USING (
  company_id IN (
    SELECT company_id
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND status = 'approved'
  )
  AND is_manager_user()
)
WITH CHECK (
  company_id IN (
    SELECT company_id
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND status = 'approved'
  )
  AND is_manager_user()
);