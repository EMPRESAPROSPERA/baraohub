-- Remover políticas existentes muito permissivas
DROP POLICY IF EXISTS "Admins can access all candidates" ON public.candidates;
DROP POLICY IF EXISTS "Users can access candidates from their company" ON public.candidates;

-- Criar política restritiva para visualização de candidatos
-- Apenas usuários de RH, admins e superadmins podem ver candidatos da sua empresa
CREATE POLICY "HR and admins can view candidates from their company" 
ON public.candidates 
FOR SELECT 
TO authenticated
USING (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('gerente_rh', 'admin_grupo', 'superadmin')
    AND profiles.status = 'approved'
  )
);

-- Política para inserção de candidatos
-- Apenas RH pode criar novos candidatos
CREATE POLICY "HR can create candidates for their company" 
ON public.candidates 
FOR INSERT 
TO authenticated
WITH CHECK (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('gerente_rh', 'admin_grupo', 'superadmin')
    AND profiles.status = 'approved'
  )
);

-- Política para atualização de candidatos
-- Apenas RH pode atualizar candidatos da sua empresa
CREATE POLICY "HR can update candidates from their company" 
ON public.candidates 
FOR UPDATE 
TO authenticated
USING (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('gerente_rh', 'admin_grupo', 'superadmin')
    AND profiles.status = 'approved'
  )
)
WITH CHECK (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('gerente_rh', 'admin_grupo', 'superadmin')
    AND profiles.status = 'approved'
  )
);

-- Política para deleção de candidatos
-- Apenas gerentes de RH e admins podem deletar candidatos
CREATE POLICY "Senior HR can delete candidates from their company" 
ON public.candidates 
FOR DELETE 
TO authenticated
USING (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role IN ('gerente_rh', 'admin_grupo', 'superadmin')
    AND profiles.status = 'approved'
  )
);

-- Restringir também as políticas de interview_questions para resolver o outro warning
DROP POLICY IF EXISTS "Users can view interview questions" ON public.interview_questions;

CREATE POLICY "Authenticated users can view interview questions" 
ON public.interview_questions 
FOR SELECT 
TO authenticated
USING (true);

-- Adicionar audit log para candidatos (rastreamento de acesso a dados sensíveis)
CREATE OR REPLACE FUNCTION public.log_candidate_access()
RETURNS TRIGGER AS $$
BEGIN
  -- Log quando dados sensíveis de candidatos são acessados
  INSERT INTO public.audit_logs (
    user_id,
    action,
    table_name,
    record_id,
    old_values,
    new_values
  ) VALUES (
    auth.uid(),
    TG_OP,
    'candidates',
    COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Criar trigger para audit log em candidatos
DROP TRIGGER IF EXISTS candidates_audit_trigger ON public.candidates;
CREATE TRIGGER candidates_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.candidates
  FOR EACH ROW EXECUTE FUNCTION public.log_candidate_access();