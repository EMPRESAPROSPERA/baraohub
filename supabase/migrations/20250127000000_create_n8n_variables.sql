-- Migration: Criar tabela de variáveis customizadas para N8N
-- Descrição: Permite criar e gerenciar variáveis customizadas que podem ser usadas nos templates de payload N8N

-- Criar tabela de variáveis N8N
CREATE TABLE IF NOT EXISTS core_n8n_variables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Identificação
  variable_name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  description TEXT,
  
  -- Tipo e valor
  variable_type TEXT NOT NULL DEFAULT 'fixed', -- 'fixed', 'computed', 'database', 'function'
  value_config JSONB NOT NULL DEFAULT '{}', -- Configuração do valor (depende do tipo)
  
  -- Categoria e organização
  category TEXT DEFAULT 'custom',
  tags TEXT[] DEFAULT '{}',
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  is_system BOOLEAN DEFAULT false, -- Variáveis do sistema não podem ser deletadas
  
  -- Multi-tenancy
  hub_company_id UUID REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  is_global BOOLEAN DEFAULT false, -- Se true, disponível para todas as empresas
  
  -- Auditoria
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_variable_type CHECK (variable_type IN ('fixed', 'computed', 'database', 'function')),
  CONSTRAINT valid_variable_name CHECK (variable_name ~ '^[a-z][a-z0-9_]*$') -- snake_case
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_n8n_variables_name ON core_n8n_variables(variable_name);
CREATE INDEX IF NOT EXISTS idx_n8n_variables_company ON core_n8n_variables(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_n8n_variables_active ON core_n8n_variables(is_active);
CREATE INDEX IF NOT EXISTS idx_n8n_variables_category ON core_n8n_variables(category);

-- Comentários
COMMENT ON TABLE core_n8n_variables IS 'Variáveis customizadas para uso em templates de payload N8N';
COMMENT ON COLUMN core_n8n_variables.variable_name IS 'Nome único da variável (snake_case, usado como {{variable_name}})';
COMMENT ON COLUMN core_n8n_variables.display_name IS 'Nome de exibição amigável';
COMMENT ON COLUMN core_n8n_variables.variable_type IS 'Tipo: fixed (valor fixo), computed (calculado), database (do banco), function (função)';
COMMENT ON COLUMN core_n8n_variables.value_config IS 'Configuração do valor (JSONB): { "value": "..." } para fixed, { "table": "...", "column": "..." } para database, etc.';
COMMENT ON COLUMN core_n8n_variables.is_global IS 'Se true, variável disponível para todas as empresas';

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION update_n8n_variables_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_n8n_variables_updated_at
  BEFORE UPDATE ON core_n8n_variables
  FOR EACH ROW
  EXECUTE FUNCTION update_n8n_variables_updated_at();

-- RLS Policies
ALTER TABLE core_n8n_variables ENABLE ROW LEVEL SECURITY;

-- Policy: Super admins podem ver todas as variáveis
CREATE POLICY "Super admins can view all variables"
  ON core_n8n_variables
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
  );

-- Policy: Super admins podem criar variáveis
CREATE POLICY "Super admins can create variables"
  ON core_n8n_variables
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
  );

-- Policy: Super admins podem atualizar variáveis
CREATE POLICY "Super admins can update variables"
  ON core_n8n_variables
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
  );

-- Policy: Super admins podem deletar variáveis não-sistema
CREATE POLICY "Super admins can delete non-system variables"
  ON core_n8n_variables
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
    AND is_system = false
  );

-- Inserir variáveis padrão do sistema
INSERT INTO core_n8n_variables (variable_name, display_name, description, variable_type, value_config, is_system, is_global, category)
VALUES
  ('instance_id', 'ID da Instância', 'ID interno da instância no sistema', 'computed', '{"source": "internal"}', true, true, 'system'),
  ('instance_name', 'Nome da Instância', 'Nome da instância Evolution', 'computed', '{"source": "internal"}', true, true, 'system'),
  ('hub_company_id', 'ID da Empresa', 'ID da empresa (multi-tenant)', 'computed', '{"source": "internal"}', true, true, 'system'),
  ('user_id', 'ID do Usuário', 'ID do usuário que executou a ação', 'computed', '{"source": "internal"}', true, true, 'system'),
  ('setup_id', 'ID do Setup', 'ID do processo de setup', 'computed', '{"source": "internal"}', true, true, 'system'),
  ('timestamp', 'Timestamp', 'Data/hora atual em formato ISO', 'function', '{"function": "nowIso"}', true, true, 'system'),
  ('server_url', 'URL do Servidor Evolution', 'URL base da Evolution API', 'computed', '{"source": "evolution_config"}', true, true, 'system'),
  ('api_key_global', 'API Key Global', 'Chave de API da Evolution', 'computed', '{"source": "evolution_config"}', true, true, 'system')
ON CONFLICT (variable_name) DO NOTHING;








