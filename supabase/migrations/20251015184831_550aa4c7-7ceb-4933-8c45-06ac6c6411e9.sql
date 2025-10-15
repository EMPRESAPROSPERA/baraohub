-- Drop existing policies that use profiles.role
DROP POLICY IF EXISTS "HR managers can create hr_employees for their company" ON public.hr_employees;
DROP POLICY IF EXISTS "HR managers can update hr_employees from their company" ON public.hr_employees;
DROP POLICY IF EXISTS "HR managers can delete hr_employees from their company" ON public.hr_employees;

-- Create new policies using user_roles table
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
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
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
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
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
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid()
    AND ur.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
  )
);