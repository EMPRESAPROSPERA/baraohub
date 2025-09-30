-- Corrigir configuração com espaço extra no nome da instância
UPDATE integration_configs 
SET config_data = jsonb_set(
  config_data,
  '{instanceName}',
  to_jsonb(trim(config_data->>'instanceName'))
)
WHERE integration_type = 'evolution_api' 
AND config_data->>'instanceName' LIKE ' %';