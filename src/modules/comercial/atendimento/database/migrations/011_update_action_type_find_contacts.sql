-- ==========================================
-- CORREÇÃO: Atualizar action_type para incluir find_contacts ao invés de import_contacts
-- ==========================================

-- Primeiro, atualizar registros existentes
UPDATE mod_comercial_atendimento_whatsapp_n8n_logs
SET action_type = 'find_contacts'
WHERE action_type = 'import_contacts';

-- Remover constraint antiga (tanto a gerada automaticamente quanto a manual)
ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_logs
DROP CONSTRAINT IF EXISTS mod_comercial_atendimento_whatsapp_n8n_logs_action_type_check;

ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_logs
DROP CONSTRAINT IF EXISTS check_action_type;

-- Adicionar nova constraint com find_contacts
ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_logs
ADD CONSTRAINT check_action_type CHECK (action_type IN ('create', 'connect', 'settings', 'webhooks', 'find_contacts', 'import_messages'));

-- Atualizar comentário
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_logs.action_type IS 'Tipo de ação: create (criar instância), connect (conectar via QR), settings (configurar), webhooks (configurar webhooks), find_contacts (buscar/importar contatos), import_messages (importar mensagens)';
