-- Migration: Criar tabelas para módulos do nicho Corretora
-- Data: 2025-12-05
-- Descrição: Cria tabelas necessárias para os módulos replicados do mp-consorcio

-- ═══════════════════════════════════════════════════════════════════════════
-- 1. TABELA: referrals (Indicações)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hub_company_id UUID NOT NULL REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  referrer_name TEXT NOT NULL,
  referrer_email TEXT,
  referrer_phone TEXT,
  referred_name TEXT NOT NULL,
  referred_email TEXT,
  referred_phone TEXT,
  deal_id UUID,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'qualified', 'converted', 'rejected')),
  referral_source TEXT NOT NULL DEFAULT 'client' CHECK (referral_source IN ('client', 'partner', 'employee', 'campaign')),
  commission_percentage NUMERIC(5,2) DEFAULT 0,
  estimated_value NUMERIC(12,2) DEFAULT 0,
  conversion_date TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referrals_hub_company_id ON referrals(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_referrals_user_id ON referrals(user_id);
CREATE INDEX IF NOT EXISTS idx_referrals_status ON referrals(status);
CREATE INDEX IF NOT EXISTS idx_referrals_deal_id ON referrals(deal_id) WHERE deal_id IS NOT NULL;

COMMENT ON TABLE referrals IS 'Indicações de clientes - Programa de indicações';
COMMENT ON COLUMN referrals.hub_company_id IS 'ID da empresa no sistema hub';

-- ═══════════════════════════════════════════════════════════════════════════
-- 2. TABELA: referral_commissions (Comissões de Indicações)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS referral_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_id UUID NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
  hub_company_id UUID NOT NULL REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  commission_amount NUMERIC(12,2) NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'approved', 'paid', 'cancelled')),
  payment_date TIMESTAMPTZ,
  payment_method TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referral_commissions_hub_company_id ON referral_commissions(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_referral_commissions_referral_id ON referral_commissions(referral_id);
CREATE INDEX IF NOT EXISTS idx_referral_commissions_payment_status ON referral_commissions(payment_status);

COMMENT ON TABLE referral_commissions IS 'Comissões pagas por indicações convertidas';

-- ═══════════════════════════════════════════════════════════════════════════
-- 3. TABELA: strategic_goals (Metas Estratégicas)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS strategic_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hub_company_id UUID NOT NULL REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'strategic' CHECK (category IN ('financial', 'commercial', 'operational', 'strategic')),
  target_value NUMERIC(12,2),
  current_value NUMERIC(12,2) DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'unidade',
  start_date DATE NOT NULL,
  target_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'paused', 'cancelled')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_strategic_goals_hub_company_id ON strategic_goals(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_strategic_goals_user_id ON strategic_goals(user_id);
CREATE INDEX IF NOT EXISTS idx_strategic_goals_status ON strategic_goals(status);
CREATE INDEX IF NOT EXISTS idx_strategic_goals_category ON strategic_goals(category);

COMMENT ON TABLE strategic_goals IS 'Metas estratégicas e objetivos do planejamento';

-- ═══════════════════════════════════════════════════════════════════════════
-- 4. TABELA: milestones (Marcos)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id UUID NOT NULL REFERENCES strategic_goals(id) ON DELETE CASCADE,
  hub_company_id UUID NOT NULL REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_date DATE NOT NULL,
  completion_percentage NUMERIC(5,2) DEFAULT 0 CHECK (completion_percentage >= 0 AND completion_percentage <= 100),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'overdue')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_milestones_hub_company_id ON milestones(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_milestones_goal_id ON milestones(goal_id);
CREATE INDEX IF NOT EXISTS idx_milestones_status ON milestones(status);
CREATE INDEX IF NOT EXISTS idx_milestones_target_date ON milestones(target_date);

COMMENT ON TABLE milestones IS 'Marcos e entregas das metas estratégicas';

-- ═══════════════════════════════════════════════════════════════════════════
-- 5. TABELA: mass_campaigns (Campanhas em Massa)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS mass_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hub_company_id UUID NOT NULL REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  message_template TEXT NOT NULL,
  scheduled_for TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sent', 'failed')),
  leads_count INTEGER DEFAULT 0,
  sent_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mass_campaigns_hub_company_id ON mass_campaigns(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_mass_campaigns_user_id ON mass_campaigns(user_id);
CREATE INDEX IF NOT EXISTS idx_mass_campaigns_status ON mass_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_mass_campaigns_scheduled_for ON mass_campaigns(scheduled_for) WHERE scheduled_for IS NOT NULL;

COMMENT ON TABLE mass_campaigns IS 'Campanhas de disparo em massa (WhatsApp/Email)';

-- ═══════════════════════════════════════════════════════════════════════════
-- 6. TABELA: settings (Configurações - se não existir)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  hub_company_id UUID REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(key, hub_company_id)
);

CREATE INDEX IF NOT EXISTS idx_settings_hub_company_id ON settings(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key);
CREATE INDEX IF NOT EXISTS idx_settings_category ON settings(category);

COMMENT ON TABLE settings IS 'Configurações do sistema por empresa';

-- ═══════════════════════════════════════════════════════════════════════════
-- 7. TRIGGERS PARA UPDATED_AT
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_referrals_updated_at
  BEFORE UPDATE ON referrals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_referral_commissions_updated_at
  BEFORE UPDATE ON referral_commissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_strategic_goals_updated_at
  BEFORE UPDATE ON strategic_goals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_milestones_updated_at
  BEFORE UPDATE ON milestones
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_mass_campaigns_updated_at
  BEFORE UPDATE ON mass_campaigns
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_settings_updated_at
  BEFORE UPDATE ON settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ═══════════════════════════════════════════════════════════════════════════
-- 8. ROW LEVEL SECURITY (RLS)
-- ═══════════════════════════════════════════════════════════════════════════

-- Habilitar RLS em todas as tabelas
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE strategic_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE mass_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Policies para referrals
CREATE POLICY "Users can view referrals from their hub company"
  ON referrals FOR SELECT
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert referrals for their hub company"
  ON referrals FOR INSERT
  WITH CHECK (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update referrals from their hub company"
  ON referrals FOR UPDATE
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Policies para referral_commissions
CREATE POLICY "Users can view referral_commissions from their hub company"
  ON referral_commissions FOR SELECT
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Policies para strategic_goals
CREATE POLICY "Users can view strategic_goals from their hub company"
  ON strategic_goals FOR SELECT
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert strategic_goals for their hub company"
  ON strategic_goals FOR INSERT
  WITH CHECK (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update strategic_goals from their hub company"
  ON strategic_goals FOR UPDATE
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Policies para milestones
CREATE POLICY "Users can view milestones from their hub company"
  ON milestones FOR SELECT
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert milestones for their hub company"
  ON milestones FOR INSERT
  WITH CHECK (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update milestones from their hub company"
  ON milestones FOR UPDATE
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Policies para mass_campaigns
CREATE POLICY "Users can view mass_campaigns from their hub company"
  ON mass_campaigns FOR SELECT
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert mass_campaigns for their hub company"
  ON mass_campaigns FOR INSERT
  WITH CHECK (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update mass_campaigns from their hub company"
  ON mass_campaigns FOR UPDATE
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Policies para settings
CREATE POLICY "Users can view settings from their hub company"
  ON settings FOR SELECT
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ) OR hub_company_id IS NULL);

CREATE POLICY "Users can insert settings for their hub company"
  ON settings FOR INSERT
  WITH CHECK (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ) OR hub_company_id IS NULL);

CREATE POLICY "Users can update settings from their hub company"
  ON settings FOR UPDATE
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ) OR hub_company_id IS NULL);

-- ═══════════════════════════════════════════════════════════════════════════
-- 9. VALIDAÇÃO
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  tables_created INTEGER := 0;
BEGIN
  SELECT COUNT(*) INTO tables_created
  FROM information_schema.tables
  WHERE table_name IN ('referrals', 'referral_commissions', 'strategic_goals', 'milestones', 'mass_campaigns', 'settings')
  AND table_schema = 'public';
  
  IF tables_created < 6 THEN
    RAISE EXCEPTION 'Erro: Nem todas as tabelas foram criadas (esperado: 6, encontrado: %)', tables_created;
  END IF;
  
  RAISE NOTICE '✅ Migration concluída com sucesso!';
  RAISE NOTICE '   - % tabelas criadas', tables_created;
  RAISE NOTICE '   - Índices criados';
  RAISE NOTICE '   - Triggers criados';
  RAISE NOTICE '   - RLS policies criadas';
END $$;

