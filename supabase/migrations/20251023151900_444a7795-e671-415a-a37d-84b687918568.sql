-- Tabela para despesas fixas mensais
CREATE TABLE IF NOT EXISTS public.fixed_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  monthly_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_fixed_expenses_company ON public.fixed_expenses(company_id);
CREATE INDEX IF NOT EXISTS idx_fixed_expenses_active ON public.fixed_expenses(company_id, is_active);

-- RLS
ALTER TABLE public.fixed_expenses ENABLE ROW LEVEL SECURITY;

-- Policy para visualização (usuários da mesma empresa)
CREATE POLICY "Users can view their company fixed expenses"
ON public.fixed_expenses
FOR SELECT
USING (
  company_id IN (
    SELECT company_id FROM public.profiles WHERE user_id = auth.uid()
  )
);

-- Policy para inserção (gerentes e admins)
CREATE POLICY "Managers can insert fixed expenses"
ON public.fixed_expenses
FOR INSERT
WITH CHECK (
  company_id IN (
    SELECT p.company_id 
    FROM public.profiles p
    JOIN public.user_roles ur ON ur.user_id = p.user_id
    WHERE p.user_id = auth.uid()
    AND ur.role IN ('gerente_financeiro', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND p.status = 'approved'
  )
);

-- Policy para atualização (gerentes e admins)
CREATE POLICY "Managers can update fixed expenses"
ON public.fixed_expenses
FOR UPDATE
USING (
  company_id IN (
    SELECT p.company_id 
    FROM public.profiles p
    JOIN public.user_roles ur ON ur.user_id = p.user_id
    WHERE p.user_id = auth.uid()
    AND ur.role IN ('gerente_financeiro', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND p.status = 'approved'
  )
);

-- Policy para deleção (gerentes e admins)
CREATE POLICY "Managers can delete fixed expenses"
ON public.fixed_expenses
FOR DELETE
USING (
  company_id IN (
    SELECT p.company_id 
    FROM public.profiles p
    JOIN public.user_roles ur ON ur.user_id = p.user_id
    WHERE p.user_id = auth.uid()
    AND ur.role IN ('gerente_financeiro', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND p.status = 'approved'
  )
);

-- Trigger para updated_at
CREATE TRIGGER update_fixed_expenses_updated_at
BEFORE UPDATE ON public.fixed_expenses
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Comentários
COMMENT ON TABLE public.fixed_expenses IS 'Despesas fixas mensais para cálculo de ponto de equilíbrio';
COMMENT ON COLUMN public.fixed_expenses.category IS 'Categoria da despesa (Aluguel, Salários, Energia, etc)';
COMMENT ON COLUMN public.fixed_expenses.monthly_amount IS 'Valor mensal da despesa fixa';