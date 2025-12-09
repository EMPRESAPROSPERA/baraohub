-- Migration: Criar tabela para configuração de payloads N8N
-- Data: 2025-01-10
-- Descrição: Tabela para armazenar templates de payloads enviados aos webhooks N8N

-- Criar tabela
CREATE TABLE IF NOT EXISTS core_n8n_webhook_payload_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type VARCHAR(100) NOT NULL UNIQUE,
  payload_template JSONB NOT NULL DEFAULT '{}'::jsonb,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT action_type_not_empty CHECK (action_type != ''),
  CONSTRAINT payload_template_is_object CHECK (jsonb_typeof(payload_template) = 'object')
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_n8n_payload_configs_action_type ON core_n8n_webhook_payload_configs(action_type);
CREATE INDEX IF NOT EXISTS idx_n8n_payload_configs_is_active ON core_n8n_webhook_payload_configs(is_active);
CREATE INDEX IF NOT EXISTS idx_n8n_payload_configs_updated_at ON core_n8n_webhook_payload_configs(updated_at DESC);

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_n8n_payload_configs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_n8n_payload_configs_updated_at
  BEFORE UPDATE ON core_n8n_webhook_payload_configs
  FOR EACH ROW
  EXECUTE FUNCTION update_n8n_payload_configs_updated_at();

-- RLS Policies (apenas super admin pode acessar)
ALTER TABLE core_n8n_webhook_payload_configs ENABLE ROW LEVEL SECURITY;

-- Policy: Apenas super admin pode ler
CREATE POLICY "Super admin can read n8n payload configs"
  ON core_n8n_webhook_payload_configs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
  );

-- Policy: Apenas super admin pode inserir
CREATE POLICY "Super admin can insert n8n payload configs"
  ON core_n8n_webhook_payload_configs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
  );

-- Policy: Apenas super admin pode atualizar
CREATE POLICY "Super admin can update n8n payload configs"
  ON core_n8n_webhook_payload_configs
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
  );

-- Policy: Apenas super admin pode deletar
CREATE POLICY "Super admin can delete n8n payload configs"
  ON core_n8n_webhook_payload_configs
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
  );

-- Comentários
COMMENT ON TABLE core_n8n_webhook_payload_configs IS 'Configurações de payloads enviados aos webhooks N8N. Acesso restrito a Super Admin.';
COMMENT ON COLUMN core_n8n_webhook_payload_configs.action_type IS 'Tipo de ação (create, connect, import_contacts, etc.)';
COMMENT ON COLUMN core_n8n_webhook_payload_configs.payload_template IS 'Template do payload com suporte a variáveis dinâmicas ({{table.column}})';
COMMENT ON COLUMN core_n8n_webhook_payload_configs.description IS 'Descrição opcional da configuração';
COMMENT ON COLUMN core_n8n_webhook_payload_configs.is_active IS 'Se a configuração está ativa e deve ser usada';

