-- ==========================================
-- MÓDULO: DISPARO
-- Descrição: Gestão de campanhas de disparo em massa
-- Dependências: Core (profiles, auth.users), Vendas (imported_leads)
-- ==========================================

-- ==========================================
-- 1. TABELA: mod_comercial_disparo_mass_campaigns
-- Campanhas de disparo em massa
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_disparo_mass_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  message_template TEXT NOT NULL,
  scheduled_for TIMESTAMPTZ,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sent', 'failed', 'cancelled')),
  leads_count INTEGER DEFAULT 0,
  sent_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_disparo_mass_campaigns_user_id ON mod_comercial_disparo_mass_campaigns(user_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_disparo_mass_campaigns_status ON mod_comercial_disparo_mass_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_disparo_mass_campaigns_scheduled_for ON mod_comercial_disparo_mass_campaigns(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_disparo_mass_campaigns_created_at ON mod_comercial_disparo_mass_campaigns(created_at DESC);

COMMENT ON TABLE mod_comercial_disparo_mass_campaigns IS 'Campanhas de disparo em massa via WhatsApp';
COMMENT ON COLUMN mod_comercial_disparo_mass_campaigns.message_template IS 'Template da mensagem com variáveis {nome}, {telefone}, etc';
COMMENT ON COLUMN mod_comercial_disparo_mass_campaigns.scheduled_for IS 'Data/hora agendada para envio (NULL = envio imediato)';

-- ==========================================
-- 2. TABELA: mod_comercial_disparo_campaign_dispatches_history
-- Histórico de disparos de campanhas
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_disparo_campaign_dispatches_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  dispatched_at TIMESTAMPTZ DEFAULT NOW(),
  leads_count INTEGER NOT NULL,
  webhook_url TEXT,
  payload JSONB,
  status TEXT DEFAULT 'pending' CHECK (status IN ('sent', 'delivered', 'failed', 'pending')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_disparo_campaign_dispatches_campaign_id ON mod_comercial_disparo_campaign_dispatches_history(campaign_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_disparo_campaign_dispatches_user_id ON mod_comercial_disparo_campaign_dispatches_history(user_id);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_disparo_campaign_dispatches_status ON mod_comercial_disparo_campaign_dispatches_history(status);
CREATE INDEX IF NOT EXISTS idx_mod_comercial_disparo_campaign_dispatches_dispatched_at ON mod_comercial_disparo_campaign_dispatches_history(dispatched_at DESC);

COMMENT ON TABLE mod_comercial_disparo_campaign_dispatches_history IS 'Histórico de envios de campanhas de disparo';
COMMENT ON COLUMN mod_comercial_disparo_campaign_dispatches_history.payload IS 'Dados enviados no disparo (JSON)';

-- ==========================================
-- FIM DO SCHEMA DISPARO
-- ==========================================



