-- Drop políticas existentes que estão conflitando
DROP POLICY IF EXISTS "Admins can access all hr_employees" ON public.hr_employees;
DROP POLICY IF EXISTS "HR managers can create hr_employees for their company" ON public.hr_employees;
DROP POLICY IF EXISTS "HR managers can update hr_employees from their company" ON public.hr_employees;
DROP POLICY IF EXISTS "HR managers can delete hr_employees from their company" ON public.hr_employees;
DROP POLICY IF EXISTS "Users can view hr_employees from their company" ON public.hr_employees;

-- Políticas PERMISSIVE para Admins (superadmin, admin_grupo) - podem fazer TUDO em qualquer empresa
CREATE POLICY "Admins can view all hr_employees"
ON public.hr_employees
FOR SELECT
TO authenticated
USING (public.is_admin_user_v2());

CREATE POLICY "Admins can insert hr_employees in any company"
ON public.hr_employees
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin_user_v2());

CREATE POLICY "Admins can update hr_employees in any company"
ON public.hr_employees
FOR UPDATE
TO authenticated
USING (public.is_admin_user_v2())
WITH CHECK (public.is_admin_user_v2());

CREATE POLICY "Admins can delete hr_employees in any company"
ON public.hr_employees
FOR DELETE
TO authenticated
USING (public.is_admin_user_v2());

-- Políticas para Gerentes de RH/Geral - só podem gerenciar funcionários da PRÓPRIA empresa
CREATE POLICY "HR managers can view hr_employees from their company"
ON public.hr_employees
FOR SELECT
TO authenticated
USING (
  company_id IN (
    SELECT p.company_id
    FROM public.profiles p
    WHERE p.user_id = auth.uid()
  )
  AND EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
  )
);

CREATE POLICY "HR managers can create hr_employees for their company"
ON public.hr_employees
FOR INSERT
TO authenticated
WITH CHECK (
  company_id IN (
    SELECT p.company_id
    FROM public.profiles p
    WHERE p.user_id = auth.uid()
  )
  AND EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('gerente_rh', 'gerente_geral')
  )
);

CREATE POLICY "HR managers can update hr_employees from their company"
ON public.hr_employees
FOR UPDATE
TO authenticated
USING (
  company_id IN (
    SELECT p.company_id
    FROM public.profiles p
    WHERE p.user_id = auth.uid()
  )
  AND EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('gerente_rh', 'gerente_geral')
  )
)
WITH CHECK (
  company_id IN (
    SELECT p.company_id
    FROM public.profiles p
    WHERE p.user_id = auth.uid()
  )
  AND EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('gerente_rh', 'gerente_geral')
  )
);

CREATE POLICY "HR managers can delete hr_employees from their company"
ON public.hr_employees
FOR DELETE
TO authenticated
USING (
  company_id IN (
    SELECT p.company_id
    FROM public.profiles p
    WHERE p.user_id = auth.uid()
  )
  AND EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('gerente_rh', 'gerente_geral')
  )
);

-- Política para usuários comuns visualizarem funcionários da empresa
CREATE POLICY "Users can view hr_employees from their company"
ON public.hr_employees
FOR SELECT
TO authenticated
USING (
  company_id IN (
    SELECT p.company_id
    FROM public.profiles p
    WHERE p.user_id = auth.uid()
  )
);