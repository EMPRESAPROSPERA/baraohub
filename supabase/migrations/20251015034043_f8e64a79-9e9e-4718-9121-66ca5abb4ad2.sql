-- Adicionar campos para rastreio, fotos e assinatura digital nas entregas
ALTER TABLE public.deliveries 
ADD COLUMN IF NOT EXISTS tracking_code TEXT,
ADD COLUMN IF NOT EXISTS tracking_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS delivery_photos JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS signature_data TEXT,
ADD COLUMN IF NOT EXISTS signed_by_name TEXT,
ADD COLUMN IF NOT EXISTS signed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS customer_phone TEXT;

-- Criar índice para busca rápida por código de rastreio
CREATE INDEX IF NOT EXISTS idx_deliveries_tracking_code ON public.deliveries(tracking_code);

-- Comentários
COMMENT ON COLUMN public.deliveries.tracking_code IS 'Código de rastreio gerado automaticamente';
COMMENT ON COLUMN public.deliveries.tracking_sent_at IS 'Data e hora do envio do código de rastreio';
COMMENT ON COLUMN public.deliveries.delivery_photos IS 'Array de URLs das fotos da entrega';
COMMENT ON COLUMN public.deliveries.signature_data IS 'Dados da assinatura digital (base64)';
COMMENT ON COLUMN public.deliveries.signed_by_name IS 'Nome de quem assinou a entrega';
COMMENT ON COLUMN public.deliveries.signed_at IS 'Data e hora da assinatura';
COMMENT ON COLUMN public.deliveries.customer_phone IS 'Telefone do cliente para envio do rastreio';