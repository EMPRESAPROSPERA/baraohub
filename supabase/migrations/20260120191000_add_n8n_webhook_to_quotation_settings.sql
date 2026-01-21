ALTER TABLE mod_comercial_vendas_quotation_settings 
ADD COLUMN IF NOT EXISTS n8n_webhook_url TEXT;

COMMENT ON COLUMN mod_comercial_vendas_quotation_settings.n8n_webhook_url IS 'URL do Webhook N8N para geração de propostas PDF';
