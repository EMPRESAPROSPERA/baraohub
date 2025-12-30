-- ==========================================
-- Adicionar campo instance_id da Evolution API
-- ==========================================
-- 
-- Campo adicionado:
-- - instance_id: UUID - ID da instância retornado pela Evolution API (instance.instanceId)
--
-- Este campo armazena o UUID único da instância na Evolution API, diferente do instance_key
-- que armazena o hash/token de autenticação.
--
-- ==========================================

-- Adicionar coluna instance_id
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
  ADD COLUMN IF NOT EXISTS instance_id UUID;

-- Comentário de documentação
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.instance_id IS 
  'ID único da instância retornado pela Evolution API (instance.instanceId). Diferente de instance_key que é o hash/token de autenticação.';

-- Índice para consultas por instance_id (útil para integrações com Evolution API)
CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_instance_id 
  ON mod_comercial_atendimento_whatsapp_instances(instance_id) 
  WHERE instance_id IS NOT NULL;

-- Índice único para garantir que não haja duplicatas de instance_id (se necessário)
-- Descomente a linha abaixo se quiser garantir unicidade:
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_whatsapp_instances_instance_id_unique 
--   ON mod_comercial_atendimento_whatsapp_instances(instance_id) 
--   WHERE instance_id IS NOT NULL;

-- ==========================================
-- Opcional: Preencher instance_id de registros existentes via step_create_data
-- ==========================================
-- 
-- Se houver registros existentes com instance_id salvo no JSONB step_create_data,
-- podemos atualizar os registros automaticamente. Descomente o UPDATE abaixo se necessário:
--
-- UPDATE mod_comercial_atendimento_whatsapp_instances i
-- SET instance_id = (s.step_create_data->>'ev_instance_id')::UUID
-- FROM mod_comercial_atendimento_whatsapp_n8n_setup s
-- WHERE s.instance_id = i.id
--   AND s.step_create_data->>'ev_instance_id' IS NOT NULL
--   AND i.instance_id IS NULL;



















