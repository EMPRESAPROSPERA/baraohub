-- Criar configuração separada para Barão dos Móveis
INSERT INTO integration_configs (
  company_id, 
  integration_type, 
  config_data, 
  is_active
) VALUES (
  'f7e8d9c0-1234-5678-9abc-def012345678', -- Barão dos Móveis
  'evolution_api',
  '{"url": "https://api.chatprospero.com.br", "apiKey": "A1698B03AE2F-4405-9446-D74E4EB47687", "instanceName": "Barão Dos Móveis"}',
  true
)
ON CONFLICT (company_id, integration_type) DO UPDATE SET
  config_data = EXCLUDED.config_data,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- Limpar a configuração incorreta da empresa Barão das Madeiras se ela não for necessária
-- ou atualizar para dados corretos da Barão das Madeiras
UPDATE integration_configs 
SET config_data = jsonb_set(
  config_data,
  '{instanceName}',
  '"Barão Das Madeiras"'
)
WHERE company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580' 
AND integration_type = 'evolution_api';