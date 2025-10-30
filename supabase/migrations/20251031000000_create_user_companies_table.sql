-- Migração: Criar tabela de associação de usuários a empresas
-- Data: 2025-10-31
-- Descrição: Implementa core_hub_user_companies para associar usuários não-admin a empresas específicas

-- ═══════════════════════════════════════════════════════════════════════════
-- TABELA: core_hub_user_companies
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS core_hub_user_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Constraint para garantir que um usuário tenha apenas uma empresa padrão
  CONSTRAINT unique_user_default_company UNIQUE NULLS NOT DISTINCT (user_id, is_default) 
    WHERE is_default = true
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_user_companies_user_id ON core_hub_user_companies(user_id);
CREATE INDEX IF NOT EXISTS idx_user_companies_company_id ON core_hub_user_companies(company_id);
CREATE INDEX IF NOT EXISTS idx_user_companies_is_default ON core_hub_user_companies(is_default) WHERE is_default = true;

-- Trigger para atualizar updated_at
CREATE TRIGGER core_hub_user_companies_updated_at
  BEFORE UPDATE ON core_hub_user_companies
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();

-- ═══════════════════════════════════════════════════════════════════════════
-- RLS POLICIES
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE core_hub_user_companies ENABLE ROW LEVEL SECURITY;

-- Usuários podem ver suas próprias associações
CREATE POLICY "Users can view own company associations" 
  ON core_hub_user_companies
  FOR SELECT 
  USING (auth.uid() = user_id);

-- Admins podem ver e gerenciar todas as associações
CREATE POLICY "Admins can view all company associations" 
  ON core_hub_user_companies
  FOR SELECT 
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('superadmin', 'admin')
    )
  );

CREATE POLICY "Admins can manage company associations" 
  ON core_hub_user_companies
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('superadmin', 'admin')
    )
  );

-- ═══════════════════════════════════════════════════════════════════════════
-- FUNÇÃO: Obter empresa padrão do usuário
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION get_user_default_company()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  default_company_id UUID;
  user_role TEXT;
BEGIN
  -- Buscar role do usuário
  SELECT role::TEXT INTO user_role
  FROM core_profiles
  WHERE user_id = auth.uid();
  
  -- Se for admin ou superadmin, retornar NULL (eles escolhem a empresa)
  IF user_role IN ('superadmin', 'admin') THEN
    RETURN NULL;
  END IF;
  
  -- Buscar empresa padrão do usuário
  SELECT company_id INTO default_company_id
  FROM core_hub_user_companies
  WHERE user_id = auth.uid()
    AND is_default = true
  LIMIT 1;
  
  -- Se não encontrou empresa padrão, buscar a primeira empresa associada
  IF default_company_id IS NULL THEN
    SELECT company_id INTO default_company_id
    FROM core_hub_user_companies
    WHERE user_id = auth.uid()
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;
  
  RETURN default_company_id;
END;
$$;

COMMENT ON FUNCTION get_user_default_company IS
'Retorna o ID da empresa padrão do usuário autenticado. Admins retornam NULL.';

-- ═══════════════════════════════════════════════════════════════════════════
-- FUNÇÃO: Verificar se usuário tem acesso a uma empresa
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION user_has_access_to_company(target_company_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role TEXT;
BEGIN
  -- Buscar role do usuário
  SELECT role::TEXT INTO user_role
  FROM core_profiles
  WHERE user_id = auth.uid();
  
  -- SuperAdmin e Admin têm acesso a todas as empresas
  IF user_role IN ('superadmin', 'admin') THEN
    RETURN TRUE;
  END IF;
  
  -- Verificar se usuário tem associação com a empresa
  RETURN EXISTS (
    SELECT 1
    FROM core_hub_user_companies
    WHERE user_id = auth.uid()
      AND company_id = target_company_id
  );
END;
$$;

COMMENT ON FUNCTION user_has_access_to_company IS
'Verifica se usuário autenticado tem acesso à empresa especificada. Admins sempre têm acesso.';

-- ═══════════════════════════════════════════════════════════════════════════
-- COMENTÁRIOS
-- ═══════════════════════════════════════════════════════════════════════════

COMMENT ON TABLE core_hub_user_companies IS
'Associa usuários a empresas específicas. Usuários não-admin devem ter pelo menos uma empresa associada.';

COMMENT ON COLUMN core_hub_user_companies.is_default IS
'Indica se esta é a empresa padrão do usuário. Apenas uma empresa pode ser padrão por usuário.';

