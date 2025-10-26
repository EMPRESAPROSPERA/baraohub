-- ==========================================
-- MÓDULO: VENDAS
-- Descrição: Gestão de vendas, metas, importação de leads e tags
-- Dependências: Core (profiles, auth.users), CRM (companies, negocios)
-- ==========================================

-- ==========================================
-- 1. TABELA: IMPORTED_LEADS
-- Leads importados via Excel
-- ==========================================

CREATE TABLE IF NOT EXISTS imported_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id TEXT,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  produto TEXT,
  status TEXT,
  responsavel TEXT,
  motivo TEXT,
  estado TEXT,
  cidade TEXT,
  obs TEXT,
  assigned_to UUID REFERENCES core_profiles(user_id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_imported_leads_user_id ON imported_leads(user_id);
CREATE INDEX IF NOT EXISTS idx_imported_leads_campaign_id ON imported_leads(campaign_id);
CREATE INDEX IF NOT EXISTS idx_imported_leads_telefone ON imported_leads(telefone);
CREATE INDEX IF NOT EXISTS idx_imported_leads_assigned_to ON imported_leads(assigned_to);
CREATE INDEX IF NOT EXISTS idx_imported_leads_created_at ON imported_leads(created_at DESC);

COMMENT ON TABLE imported_leads IS 'Leads importados de arquivos Excel/planilhas';
COMMENT ON COLUMN imported_leads.campaign_id IS 'ID da campanha de disparo associada (se houver)';
COMMENT ON COLUMN imported_leads.assigned_to IS 'Vendedor atribuído ao lead';

-- ==========================================
-- 2. TABELA: TAGS
-- Tags para organização de leads, negócios e conversas
-- ==========================================

CREATE TABLE IF NOT EXISTS tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#A48CF0',
  category TEXT DEFAULT 'general',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_tags_user_id ON tags(user_id);
CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name);
CREATE INDEX IF NOT EXISTS idx_tags_category ON tags(category);

COMMENT ON TABLE tags IS 'Tags para categorização e organização de leads, negócios e conversas';
COMMENT ON COLUMN tags.color IS 'Cor para identificação visual da tag';
COMMENT ON COLUMN tags.category IS 'Categoria da tag (general, priority, status, etc)';

-- ==========================================
-- 3. TABELA: SALES_GOALS
-- Metas de vendas
-- ==========================================

CREATE TABLE IF NOT EXISTS sales_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_value NUMERIC NOT NULL,
  current_value NUMERIC DEFAULT 0,
  goal_type TEXT DEFAULT 'monthly' CHECK (goal_type IN ('monthly', 'quarterly', 'yearly', 'custom')),
  target_month INTEGER CHECK (target_month BETWEEN 1 AND 12),
  target_year INTEGER,
  deadline DATE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sales_goals_user_id ON sales_goals(user_id);
CREATE INDEX IF NOT EXISTS idx_sales_goals_status ON sales_goals(status);
CREATE INDEX IF NOT EXISTS idx_sales_goals_goal_type ON sales_goals(goal_type);
CREATE INDEX IF NOT EXISTS idx_sales_goals_deadline ON sales_goals(deadline);

COMMENT ON TABLE sales_goals IS 'Metas de vendas por vendedor';
COMMENT ON COLUMN sales_goals.goal_type IS 'Tipo de meta: mensal, trimestral, anual ou customizada';
COMMENT ON COLUMN sales_goals.current_value IS 'Valor atual atingido da meta';

-- ==========================================
-- FIM DO SCHEMA VENDAS
-- ==========================================



