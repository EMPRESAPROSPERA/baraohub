-- ==========================================
-- Adicionar campos para rastrear setup e origem da importação
-- ==========================================
-- 
-- Campos adicionados:
-- - setup_completed: BOOLEAN - indica se o setup foi concluído
-- - import_source: TEXT - identifica a origem: 'evolution' ou 'manual'
--
-- ==========================================

-- Adicionar coluna setup_completed
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
  ADD COLUMN IF NOT EXISTS setup_completed BOOLEAN DEFAULT false;

-- Adicionar coluna import_source
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
  ADD COLUMN IF NOT EXISTS import_source TEXT 
    CHECK (import_source IS NULL OR import_source IN ('evolution', 'manual'));

-- Comentários de documentação
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.setup_completed IS 
  'Indica se o setup completo da instância foi concluído (via Evolution N8N ou manualmente)';

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.import_source IS 
  'Origem da importação/criação da instância: "evolution" (via Evolution API/N8N) ou "manual" (importação manual pelo usuário)';

-- Índice para consultas por setup_completed
CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_setup_completed 
  ON mod_comercial_atendimento_whatsapp_instances(setup_completed) 
  WHERE setup_completed = false;

-- Índice para consultas por import_source
CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_import_source 
  ON mod_comercial_atendimento_whatsapp_instances(import_source);

-- ==========================================
-- Atualizar registros existentes baseado na presença de setup N8N
-- ==========================================

-- Marcar instâncias que têm setup completo como concluídas
UPDATE mod_comercial_atendimento_whatsapp_instances i
SET 
  setup_completed = true,
  import_source = 'evolution'
WHERE EXISTS (
  SELECT 1 
  FROM mod_comercial_atendimento_whatsapp_n8n_setup s
  WHERE s.instance_id = i.id
    AND s.overall_status = 'completed'
);

-- Marcar instâncias que têm setup incompleto como não concluídas e origem evolution
UPDATE mod_comercial_atendimento_whatsapp_instances i
SET 
  setup_completed = false,
  import_source = 'evolution'
WHERE EXISTS (
  SELECT 1 
  FROM mod_comercial_atendimento_whatsapp_n8n_setup s
  WHERE s.instance_id = i.id
    AND s.overall_status != 'completed'
    AND (s.overall_status IS NOT NULL OR s.step_create_status IS NOT NULL)
)
AND i.import_source IS NULL;

-- Instâncias sem setup N8N são consideradas importação manual (se já existirem)
-- (Deixar NULL para novas instâncias criadas manualmente)
-- Não vamos atualizar automaticamente, deixar para o código definir quando for importação manual

