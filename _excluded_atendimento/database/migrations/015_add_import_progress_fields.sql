-- Migration 015: Adicionar campos de progresso de importação em tempo real
-- Data: 05/11/2025
-- Descrição: Permite acompanhar o progresso da importação de contatos em tempo real via UI
-- Tempo estimado: 1 minuto

-- ==========================================
-- CAMPOS DE PROGRESSO DE IMPORTAÇÃO
-- ==========================================

-- Adicionar campos de progresso de importação
ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup
ADD COLUMN IF NOT EXISTS import_progress integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS import_progress_current integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS import_progress_total integer DEFAULT 0;

-- Adicionar comentários nos campos
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.import_progress IS 'Progresso da importação de contatos em porcentagem (0-100)';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.import_progress_current IS 'Número de contatos processados até agora';
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.import_progress_total IS 'Total de contatos a serem processados';

-- Adicionar índice para otimizar queries de progresso
CREATE INDEX IF NOT EXISTS idx_n8n_setup_import_progress 
ON mod_comercial_atendimento_whatsapp_n8n_setup(import_progress) 
WHERE import_progress > 0 AND import_progress < 100;

-- ==========================================
-- VALIDAÇÃO
-- ==========================================

-- Verificar campos criados
SELECT 
  column_name, 
  data_type, 
  column_default, 
  is_nullable,
  col_description('mod_comercial_atendimento_whatsapp_n8n_setup'::regclass, ordinal_position) as description
FROM information_schema.columns
WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup'
  AND column_name LIKE 'import_progress%'
ORDER BY column_name;

-- Verificar índice criado
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'mod_comercial_atendimento_whatsapp_n8n_setup'
  AND indexname = 'idx_n8n_setup_import_progress';

