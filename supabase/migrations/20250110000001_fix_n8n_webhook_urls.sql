-- ============================================================================
-- Migração: Corrigir URLs do Webhook N8N
-- Data: 2025-01-10
-- Descrição: Corrige URLs incorretas do Supabase Functions para URL correta do N8N
-- ============================================================================

-- Atualizar todos os setups que têm URL do Supabase Functions para URL do N8N
UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET 
  n8n_webhook_url = 'https://webhookn8n.chatprospero.com.br/webhook/evolution-setup',
  updated_at = NOW()
WHERE 
  n8n_webhook_url LIKE '%supabase.co/functions/v1/whatsapp-webhook%'
  OR n8n_webhook_url LIKE '%supabase.co/functions/v1/evolution-webhook%'
  OR n8n_webhook_url LIKE '%/functions/v1/whatsapp-webhook%';

-- Log da correção
DO $$
DECLARE
  updated_count INTEGER;
BEGIN
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  IF updated_count > 0 THEN
    RAISE NOTICE '✅ Corrigidas % URLs do webhook N8N', updated_count;
  ELSE
    RAISE NOTICE 'ℹ️ Nenhuma URL incorreta encontrada para corrigir';
  END IF;
END $$;

-- Verificar se há mais URLs incorretas
SELECT 
  id,
  instance_id,
  n8n_webhook_url,
  CASE 
    WHEN n8n_webhook_url LIKE '%supabase.co/functions%' THEN '❌ INCORRETA'
    WHEN n8n_webhook_url LIKE '%webhookn8n.chatprospero.com.br%' THEN '✅ CORRETA'
    ELSE '⚠️ VERIFICAR'
  END as status_url
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE n8n_webhook_url IS NOT NULL
ORDER BY created_at DESC;

