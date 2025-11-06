-- ==========================================
-- CORREÇÃO: Ajustar step_connect_status para refletir corretamente o estado
-- Step "connect" só deve estar como 'completed' se a instância estiver realmente conectada
-- Se apenas gerou QR code (mas não conectou), deve permanecer como 'processing'
-- ==========================================

-- Atualizar registros que estão como 'completed' mas não têm status de conexão
UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET 
  step_connect_status = 'processing',
  step_connect_completed_at = NULL,
  updated_at = NOW()
WHERE 
  step_connect_status = 'completed'
  AND (
    -- Não tem ev_status como 'connected' ou 'open'
    (step_connect_data->>'ev_status' IS NULL OR step_connect_data->>'ev_status' NOT IN ('connected', 'open'))
    AND (step_connect_data->>'status' IS NULL OR step_connect_data->>'status' NOT IN ('connected', 'open'))
  )
  AND (
    -- Mas tem QR code (ou seja, gerou QR code mas não conectou ainda)
    step_connect_qr_code IS NOT NULL
    OR step_connect_data->>'ev_base64' IS NOT NULL
    OR step_connect_data->>'base64' IS NOT NULL
  );

-- Atualizar comentário da coluna para refletir o comportamento correto
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.step_connect_data IS 'Dados da etapa de conexão: QR code (ev_base64/base64), status da conexão (ev_status/status: connected/open quando conectado, close/null quando apenas QR code gerado), phone_number quando conectado. IMPORTANTE: step_connect_status só deve ser "completed" quando ev_status/status = "connected" ou "open". Se apenas gerou QR code, status deve permanecer "processing".';

