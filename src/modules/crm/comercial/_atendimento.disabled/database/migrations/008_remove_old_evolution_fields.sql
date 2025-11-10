-- ==========================================
-- MIGRATION: Remover campos antigos da Evolution API (sem prefixo ev_)
-- Objetivo: Limpar campos duplicados após migration 007
-- ==========================================

UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET step_create_data = step_create_data
  -- Remover apenas campos antigos da Evolution API (que já foram migrados para ev_*)
  - 'instance_id_evolution'  
  - 'hash'                   
  - 'integration'            
  - 'status'                 
  - 'webhook_wa_business'    
  - 'access_token_wa_business'
  - 'settings'               
  - 'webhook'                
  - 'websocket'              
  - 'rabbitmq'               
  - 'nats'                   
  - 'sqs'                    
WHERE step_create_data IS NOT NULL
  AND step_create_data != '{}'::jsonb
  AND (
    -- Apenas remover se ainda tiver campos antigos E já tiver campos novos
    (step_create_data ? 'hash' AND step_create_data ? 'ev_hash')
    OR (step_create_data ? 'instance_id_evolution' AND step_create_data ? 'ev_instance_id')
    OR (step_create_data ? 'integration' AND step_create_data ? 'ev_integration')
    OR (step_create_data ? 'status' AND step_create_data ? 'ev_status')
    OR (step_create_data ? 'settings' AND step_create_data ? 'ev_settings')
    OR (step_create_data ? 'webhook' AND step_create_data ? 'ev_webhook')
  );

