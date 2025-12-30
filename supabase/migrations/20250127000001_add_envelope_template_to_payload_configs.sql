-- Migration: Adicionar campo envelope_template à tabela de payload configs
-- Descrição: Suporta o novo formato visual de templates de envelope

-- Adicionar coluna envelope_template (JSONB)
ALTER TABLE core_n8n_webhook_payload_configs
ADD COLUMN IF NOT EXISTS envelope_template JSONB;

-- Comentário
COMMENT ON COLUMN core_n8n_webhook_payload_configs.envelope_template IS 'Template visual do envelope estruturado com seções e campos configuráveis';








