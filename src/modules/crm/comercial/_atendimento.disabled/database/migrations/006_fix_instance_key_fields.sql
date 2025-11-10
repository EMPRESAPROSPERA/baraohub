-- ==========================================
-- FIX: Renomear api_key para instance_key nas integrações
-- O "hash" retornado pela Evolution API é a Instance Key (específica da instância)
-- A API Key é global e está em core_settings
-- ==========================================

-- Renomear api_key para instance_key na tabela mod_comercial_atendimento_whatsapp_integrations
DO $$ 
BEGIN
  -- Verificar se a coluna api_key existe
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_integrations' 
    AND column_name = 'api_key'
  ) THEN
    -- Verificar se instance_key já existe
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'mod_comercial_atendimento_whatsapp_integrations' 
      AND column_name = 'instance_key'
    ) THEN
      -- Renomear api_key para instance_key
      ALTER TABLE mod_comercial_atendimento_whatsapp_integrations 
      RENAME COLUMN api_key TO instance_key;
      
      COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_integrations.instance_key IS 'Instance Key (hash) específica desta instância, retornada pela Evolution API. Diferente da API Key global.';
    ELSE
      -- Se instance_key já existe, mover dados de api_key para instance_key se instance_key estiver vazio
      UPDATE mod_comercial_atendimento_whatsapp_integrations
      SET instance_key = api_key
      WHERE (instance_key IS NULL OR instance_key = '') 
      AND api_key IS NOT NULL 
      AND api_key != '';
      
      -- Depois remover api_key
      ALTER TABLE mod_comercial_atendimento_whatsapp_integrations 
      DROP COLUMN api_key;
    END IF;
  END IF;
END $$;

-- Atualizar comentários
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.instance_key IS 'Instance Key (hash) específica desta instância, retornada pela Evolution API ao criar a instância. Diferente da API Key global usada para autenticação.';

-- Verificar se o campo instance_key está correto em mod_comercial_atendimento_whatsapp_instances
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_instances' 
    AND column_name = 'instance_key'
  ) THEN
    ALTER TABLE mod_comercial_atendimento_whatsapp_instances 
    ADD COLUMN instance_key TEXT;
    
    COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.instance_key IS 'Instance Key (hash) específica desta instância, retornada pela Evolution API ao criar a instância. Diferente da API Key global usada para autenticação.';
  END IF;
END $$;

-- ==========================================
-- FIM DA MIGRATION
-- ==========================================

