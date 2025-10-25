-- Remover policy antiga de DELETE
DROP POLICY IF EXISTS "HR managers can delete hr_employees from their company" ON public.hr_employees;

-- Criar nova policy de DELETE para gerentes (consistente com INSERT e UPDATE)
CREATE POLICY "Managers can delete employees from their company"
ON public.hr_employees
FOR DELETE
TO authenticated
USING (
  company_id IN (
    SELECT company_id
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND status = 'approved'
  )
  AND is_manager_user()
);