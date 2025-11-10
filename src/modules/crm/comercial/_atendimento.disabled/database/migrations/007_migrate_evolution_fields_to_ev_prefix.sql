-- ==========================================
-- MIGRATION: Renomear campos da Evolution API para prefixo ev_
-- Objetivo: Padronizar nomes dos campos da Evolution API com prefixo ev_
-- para facilitar manutenção futura
-- ==========================================

-- Atualizar campos existentes com prefixo ev_
-- Mantém compatibilidade: se já existir ev_*, não sobrescreve

UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET step_create_data = step_create_data
  -- Mover campos da Evolution API para nomes com prefixo ev_
  || jsonb_build_object(
    'ev_instance_id', COALESCE(step_create_data->>'ev_instance_id', step_create_data->>'instance_id_evolution'),
    'ev_hash', COALESCE(step_create_data->>'ev_hash', step_create_data->>'hash'),
    'ev_integration', COALESCE(step_create_data->>'ev_integration', step_create_data->>'integration'),
    'ev_status', COALESCE(step_create_data->>'ev_status', step_create_data->>'status'),
    'ev_webhook_wa_business', COALESCE(step_create_data->'ev_webhook_wa_business', step_create_data->'webhook_wa_business'),
    'ev_access_token_wa_business', COALESCE(step_create_data->>'ev_access_token_wa_business', step_create_data->>'access_token_wa_business'),
    'ev_settings', COALESCE(step_create_data->'ev_settings', step_create_data->'settings'),
    'ev_webhook', COALESCE(step_create_data->'ev_webhook', step_create_data->'webhook'),
    'ev_websocket', COALESCE(step_create_data->'ev_websocket', step_create_data->'websocket'),
    'ev_rabbitmq', COALESCE(step_create_data->'ev_rabbitmq', step_create_data->'rabbitmq'),
    'ev_nats', COALESCE(step_create_data->'ev_nats', step_create_data->'nats'),
    'ev_sqs', COALESCE(step_create_data->'ev_sqs', step_create_data->'sqs')
  )
  -- Remover campos antigos (sem prefixo) apenas se não forem campos do nosso sistema
  -- Campos do nosso sistema que devem permanecer: instance_name, company_id, instance_scope, etc.
  - 'instance_id_evolution'  -- Remover campo antigo
  - 'hash'                   -- Remover campo antigo (se não for campo do sistema)
  - 'integration'            -- Remover campo antigo
  - 'status'                 -- Remover campo antigo (ev_status deve ser usado)
  - 'webhook_wa_business'    -- Remover campo antigo
  - 'access_token_wa_business' -- Remover campo antigo
  - 'settings'               -- Remover campo antigo (ev_settings deve ser usado)
  - 'webhook'                -- Remover campo antigo (ev_webhook deve ser usado)
  - 'websocket'              -- Remover campo antigo
  - 'rabbitmq'               -- Remover campo antigo
  - 'nats'                   -- Remover campo antigo
  - 'sqs'                    -- Remover campo antigo
WHERE step_create_data IS NOT NULL
  AND step_create_data != '{}'::jsonb
  AND (
    -- Apenas atualizar se tiver campos antigos
    step_create_data ? 'hash' 
    OR step_create_data ? 'instance_id_evolution'
    OR step_create_data ? 'integration'
    OR step_create_data ? 'status'
    OR step_create_data ? 'settings'
    OR step_create_data ? 'webhook'
  );

-- Comentário explicativo
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.step_create_data IS 
'Dados da etapa de criação: Campos do sistema (instance_name, company_id, instance_scope, etc) e campos da Evolution API com prefixo ev_ (ev_instance_id, ev_hash, ev_integration, ev_status, ev_webhook_wa_business, ev_access_token_wa_business, ev_settings, ev_webhook, ev_websocket, ev_rabbitmq, ev_nats, ev_sqs). 
MIGRATION 007: Campos antigos sem prefixo foram migrados para formato ev_ em 2025-01-28.
MIGRATION remove_old_evolution_fields: Campos antigos foram removidos, apenas campos com prefixo ev_ permanecem.';

