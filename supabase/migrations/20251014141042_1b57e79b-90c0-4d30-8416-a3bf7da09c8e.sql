-- Criar tabela hr_employees para gerenciar funcionários independente de acesso ao sistema
CREATE TABLE IF NOT EXISTS public.hr_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT,
  cpf TEXT,
  phone TEXT,
  birth_date DATE,
  address TEXT,
  position TEXT,
  department TEXT,
  salary NUMERIC(10,2),
  hire_date DATE,
  role TEXT DEFAULT 'colaborador',
  is_archived BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  CONSTRAINT hr_employees_company_id_email_unique UNIQUE(company_id, email)
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_hr_employees_company_id ON public.hr_employees(company_id);
CREATE INDEX IF NOT EXISTS idx_hr_employees_user_id ON public.hr_employees(user_id);
CREATE INDEX IF NOT EXISTS idx_hr_employees_email ON public.hr_employees(email) WHERE email IS NOT NULL;

-- Trigger para atualizar updated_at
CREATE TRIGGER update_hr_employees_updated_at
  BEFORE UPDATE ON public.hr_employees
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Habilitar RLS
ALTER TABLE public.hr_employees ENABLE ROW LEVEL SECURITY;

-- Policy: Usuários podem ver funcionários da sua empresa
CREATE POLICY "Users can view hr_employees from their company"
  ON public.hr_employees
  FOR SELECT
  USING (
    company_id IN (
      SELECT company_id 
      FROM public.profiles 
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Gerentes de RH podem criar funcionários na sua empresa
CREATE POLICY "HR managers can create hr_employees for their company"
  ON public.hr_employees
  FOR INSERT
  WITH CHECK (
    company_id IN (
      SELECT p.company_id
      FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
        AND p.status = 'approved'
    )
  );

-- Policy: Gerentes de RH podem atualizar funcionários da sua empresa
CREATE POLICY "HR managers can update hr_employees from their company"
  ON public.hr_employees
  FOR UPDATE
  USING (
    company_id IN (
      SELECT p.company_id
      FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
        AND p.status = 'approved'
    )
  );

-- Policy: Gerentes de RH podem deletar funcionários da sua empresa
CREATE POLICY "HR managers can delete hr_employees from their company"
  ON public.hr_employees
  FOR DELETE
  USING (
    company_id IN (
      SELECT p.company_id
      FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
        AND p.status = 'approved'
    )
  );

-- Policy: Admins podem acessar todos hr_employees
CREATE POLICY "Admins can access all hr_employees"
  ON public.hr_employees
  FOR ALL
  USING (is_admin_user());

-- Comentários
COMMENT ON TABLE public.hr_employees IS 'Tabela de funcionários do RH. Permite cadastro sem e-mail (sem acesso ao sistema).';
COMMENT ON COLUMN public.hr_employees.user_id IS 'Referência ao usuário no Auth. NULL se o funcionário não tem acesso ao sistema.';
COMMENT ON COLUMN public.hr_employees.email IS 'E-mail do funcionário. Obrigatório apenas se criar acesso ao sistema.';