-- Adicionar coluna n8n_webhook_url na tabela sales_funnels
ALTER TABLE public.sales_funnels 
ADD COLUMN IF NOT EXISTS n8n_webhook_url TEXT;