-- Correção da função de validação de role
-- Data: 2025-09-28

-- Corrigir função para validação de role usando cast adequado
CREATE OR REPLACE FUNCTION public.user_has_role(required_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role::text = ANY(required_roles)
    AND status = 'approved'
  );
$$;

-- Criar políticas de segurança mais específicas
CREATE POLICY "Only financial managers can create bank accounts" 
ON public.bank_accounts 
FOR INSERT 
WITH CHECK (
  public.user_has_role(ARRAY['gerente_financeiro', 'gerente_geral', 'admin_grupo', 'superadmin'])
);

-- Função específica para validar acesso financeiro
CREATE OR REPLACE FUNCTION public.is_financial_manager()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('gerente_financeiro', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND status = 'approved'
  );
$$;

-- Aplicar políticas usando a função correta
CREATE POLICY "Financial managers can manage cost centers" 
ON public.cost_centers 
FOR ALL 
USING (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid()
  ) AND public.is_financial_manager()
) 
WITH CHECK (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid()
  ) AND public.is_financial_manager()
);

CREATE POLICY "Financial managers can manage chart of accounts" 
ON public.chart_of_accounts 
FOR INSERT 
WITH CHECK (
  company_id IN (
    SELECT profiles.company_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid()
  ) AND public.is_financial_manager()
);