-- Agora atualizar as políticas RLS para incluir gerente_geral
DROP POLICY IF EXISTS "HR and admins can view candidates from their company" ON public.candidates;
DROP POLICY IF EXISTS "HR can create candidates for their company" ON public.candidates;
DROP POLICY IF EXISTS "HR can update candidates from their company" ON public.candidates;
DROP POLICY IF EXISTS "Senior HR can delete candidates from their company" ON public.candidates;

-- Recriar políticas com os roles corretos incluindo gerente_geral
CREATE POLICY "HR and managers can view candidates from their company" 
ON public.candidates 
FOR SELECT 
TO authenticated
USING (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND profiles.status = 'approved'
  )
);

CREATE POLICY "HR and managers can create candidates for their company" 
ON public.candidates 
FOR INSERT 
TO authenticated
WITH CHECK (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND profiles.status = 'approved'
  )
);

CREATE POLICY "HR and managers can update candidates from their company" 
ON public.candidates 
FOR UPDATE 
TO authenticated
USING (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND profiles.status = 'approved'
  )
)
WITH CHECK (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND profiles.status = 'approved'
  )
);

CREATE POLICY "Senior managers can delete candidates from their company" 
ON public.candidates 
FOR DELETE 
TO authenticated
USING (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND profiles.status = 'approved'
  )
);