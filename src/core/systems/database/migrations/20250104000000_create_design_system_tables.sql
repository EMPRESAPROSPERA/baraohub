-- =====================================================
-- SISTEMA DE DESIGN CUSTOMIZÁVEL MULTI-TENANT
-- Criado: 04/12/2025
-- Atualizado: 04/12/2025
-- 
-- Permite criar e gerenciar temas customizados por:
-- - Sistema global
-- - Empresa (multi-tenant com core_hub_companies)
-- - Scope Sets (grupos de empresas)
-- - Módulo específico
-- - Usuário individual
-- =====================================================

-- =====================================================
-- VERIFICAR DEPENDÊNCIAS
-- =====================================================
-- Este sistema depende do hub multi-tenant estar instalado
-- Requer: core_hub_companies, core_hub_scope_sets

-- =====================================================
-- TABELA: core_hub_design_themes
-- Temas de design customizáveis
-- =====================================================
CREATE TABLE IF NOT EXISTS core_hub_design_themes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Identificação
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  
  -- Tipo de tema
  type VARCHAR(50) NOT NULL DEFAULT 'custom', -- 'system', 'custom', 'company', 'module', 'user'
  
  -- Escopo Multi-Tenant (NOVO)
  hub_company_id UUID REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  is_global BOOLEAN DEFAULT false,
  effective_scope VARCHAR(50) DEFAULT 'per_company', -- 'global', 'per_company', 'per_unit', 'hybrid'
  
  -- Escopo adicional
  module_id VARCHAR(100), -- ID do módulo (se aplicável)
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Tema base (herança)
  parent_theme_id UUID REFERENCES core_hub_design_themes(id) ON DELETE SET NULL,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  is_default BOOLEAN DEFAULT false,
  
  -- Ordem de prioridade (maior = mais prioritário)
  priority INTEGER DEFAULT 0,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Constraints
  CONSTRAINT unique_default_per_scope UNIQUE NULLS NOT DISTINCT (hub_company_id, is_default) WHERE is_default = true,
  CONSTRAINT valid_type CHECK (type IN ('system', 'custom', 'company', 'module', 'user')),
  CONSTRAINT valid_effective_scope CHECK (effective_scope IN ('global', 'per_company', 'per_unit', 'hybrid'))
);

-- Índices
CREATE INDEX idx_core_hub_design_themes_hub_company ON core_hub_design_themes(hub_company_id) WHERE hub_company_id IS NOT NULL;
CREATE INDEX idx_core_hub_design_themes_scope_set ON core_hub_design_themes(scope_set_id) WHERE scope_set_id IS NOT NULL;
CREATE INDEX idx_core_hub_design_themes_module ON core_hub_design_themes(module_id) WHERE module_id IS NOT NULL;
CREATE INDEX idx_core_hub_design_themes_user ON core_hub_design_themes(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_core_hub_design_themes_active ON core_hub_design_themes(is_active) WHERE is_active = true;
CREATE INDEX idx_core_hub_design_themes_global ON core_hub_design_themes(is_global) WHERE is_global = true;
CREATE INDEX idx_core_hub_design_themes_type ON core_hub_design_themes(type);

-- =====================================================
-- TABELA: core_hub_design_tokens
-- Tokens individuais de design (cores, espaçamentos, etc.)
-- =====================================================
CREATE TABLE IF NOT EXISTS core_hub_design_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Relacionamento com tema
  theme_id UUID NOT NULL REFERENCES core_hub_design_themes(id) ON DELETE CASCADE,
  
  -- Identificação do token
  category VARCHAR(50) NOT NULL, -- 'color', 'spacing', 'typography', 'gradient', 'shadow', 'border'
  subcategory VARCHAR(50), -- 'semantic', 'brand', 'neutral', etc.
  token_name VARCHAR(100) NOT NULL, -- 'primary', 'success', 'danger', etc.
  
  -- Valor do token
  token_value TEXT NOT NULL, -- CSS value (hex, hsl, rem, px, etc.)
  css_variable VARCHAR(100), -- Nome da variável CSS (--primary-color)
  
  -- Metadata
  description TEXT,
  usage_context TEXT, -- Onde/quando usar este token
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_token_per_theme UNIQUE (theme_id, category, subcategory, token_name)
);

-- Índices
CREATE INDEX idx_core_hub_design_tokens_theme ON core_hub_design_tokens(theme_id);
CREATE INDEX idx_core_hub_design_tokens_category ON core_hub_design_tokens(category);
CREATE INDEX idx_core_hub_design_tokens_lookup ON core_hub_design_tokens(theme_id, category, token_name);

-- =====================================================
-- TABELA: core_hub_design_presets
-- Presets pré-configurados (ex: modo claro/escuro, compact/spacious)
-- =====================================================
CREATE TABLE IF NOT EXISTS core_hub_design_presets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Identificação
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  
  -- Categoria do preset
  preset_type VARCHAR(50) NOT NULL, -- 'mode' (light/dark), 'density' (compact/default), 'accessibility'
  
  -- Configuração (JSON)
  config JSONB NOT NULL DEFAULT '{}',
  
  -- Preview
  thumbnail_url TEXT,
  
  -- Status
  is_system BOOLEAN DEFAULT false, -- Se é preset do sistema (não editável)
  is_active BOOLEAN DEFAULT true,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT valid_preset_type CHECK (preset_type IN ('mode', 'density', 'accessibility', 'custom'))
);

-- Índices
CREATE INDEX idx_core_hub_design_presets_type ON core_hub_design_presets(preset_type);
CREATE INDEX idx_core_hub_design_presets_active ON core_hub_design_presets(is_active) WHERE is_active = true;

-- =====================================================
-- TABELA: core_hub_design_components
-- Estilos customizados para componentes específicos
-- =====================================================
CREATE TABLE IF NOT EXISTS core_hub_design_components (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Relacionamento com tema
  theme_id UUID NOT NULL REFERENCES core_hub_design_themes(id) ON DELETE CASCADE,
  
  -- Identificação do componente
  component_type VARCHAR(100) NOT NULL, -- 'button', 'card', 'sidebar', 'header', etc.
  variant VARCHAR(50), -- 'primary', 'secondary', 'ghost', etc.
  
  -- Classes CSS
  base_classes TEXT, -- Classes base do componente
  hover_classes TEXT, -- Classes no hover
  active_classes TEXT, -- Classes quando ativo
  disabled_classes TEXT, -- Classes quando desabilitado
  
  -- Estilos inline (se necessário)
  custom_css TEXT, -- CSS customizado adicional
  
  -- Metadata
  description TEXT,
  preview_url TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_component_per_theme UNIQUE (theme_id, component_type, variant)
);

-- Índices
CREATE INDEX idx_core_hub_design_components_theme ON core_hub_design_components(theme_id);
CREATE INDEX idx_core_hub_design_components_type ON core_hub_design_components(component_type);

-- =====================================================
-- TABELA: core_hub_user_theme_preferences
-- Preferências de tema por usuário
-- =====================================================
CREATE TABLE IF NOT EXISTS core_hub_user_theme_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Usuário
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Temas selecionados (herança em cascata)
  global_theme_id UUID REFERENCES core_hub_design_themes(id) ON DELETE SET NULL,
  company_theme_id UUID REFERENCES core_hub_design_themes(id) ON DELETE SET NULL,
  
  -- Preferências específicas
  preset_mode VARCHAR(50) DEFAULT 'light', -- 'light', 'dark', 'auto'
  preset_density VARCHAR(50) DEFAULT 'default', -- 'compact', 'default', 'comfortable'
  
  -- Overrides personalizados (JSON)
  custom_overrides JSONB DEFAULT '{}',
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT unique_user_preferences UNIQUE (user_id)
);

-- Índices
CREATE INDEX idx_core_hub_user_theme_prefs_user ON core_hub_user_theme_preferences(user_id);

-- =====================================================
-- TABELA: core_hub_design_system_settings
-- Configurações globais do sistema de design
-- =====================================================
CREATE TABLE IF NOT EXISTS core_hub_design_system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Chave de configuração
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value JSONB NOT NULL DEFAULT '{}',
  
  -- Metadata
  description TEXT,
  category VARCHAR(50), -- 'global', 'colors', 'typography', 'spacing', etc.
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Índices
CREATE INDEX idx_core_hub_design_settings_category ON core_hub_design_system_settings(category);

-- =====================================================
-- FUNÇÕES E TRIGGERS
-- =====================================================

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_core_hub_design_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para updated_at
CREATE TRIGGER update_core_hub_design_themes_timestamp
  BEFORE UPDATE ON core_hub_design_themes
  FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();

CREATE TRIGGER update_core_hub_design_tokens_timestamp
  BEFORE UPDATE ON core_hub_design_tokens
  FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();

CREATE TRIGGER update_core_hub_design_presets_timestamp
  BEFORE UPDATE ON core_hub_design_presets
  FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();

CREATE TRIGGER update_core_hub_design_components_timestamp
  BEFORE UPDATE ON core_hub_design_components
  FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();

CREATE TRIGGER update_core_hub_user_theme_prefs_timestamp
  BEFORE UPDATE ON core_hub_user_theme_preferences
  FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();

CREATE TRIGGER update_core_hub_design_settings_timestamp
  BEFORE UPDATE ON core_hub_design_system_settings
  FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();

-- =====================================================
-- RLS (Row Level Security)
-- =====================================================

-- Habilitar RLS
ALTER TABLE core_hub_design_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_design_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_design_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_design_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_user_theme_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_design_system_settings ENABLE ROW LEVEL SECURITY;

-- Políticas para core_hub_design_themes
CREATE POLICY "Temas globais são visíveis para todos"
  ON core_hub_design_themes FOR SELECT
  USING (is_active = true AND is_global = true);

CREATE POLICY "Temas públicos do sistema são visíveis"
  ON core_hub_design_themes FOR SELECT
  USING (is_active = true AND type = 'system' AND hub_company_id IS NULL);

CREATE POLICY "Temas da empresa visíveis para membros"
  ON core_hub_design_themes FOR SELECT
  USING (
    hub_company_id IN (
      SELECT company_id FROM core_profiles 
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Temas por scope set visíveis para membros"
  ON core_hub_design_themes FOR SELECT
  USING (
    scope_set_id IN (
      SELECT scope_set_id FROM core_hub_scope_set_members
      WHERE company_id IN (
        SELECT company_id FROM core_profiles WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Temas do usuário visíveis apenas para ele"
  ON core_hub_design_themes FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Admins podem gerenciar temas"
  ON core_hub_design_themes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid() 
      AND role IN ('superadmin', 'admin')
    )
  );

-- Políticas para core_hub_design_tokens
CREATE POLICY "Tokens visíveis se tema visível"
  ON core_hub_design_tokens FOR SELECT
  USING (
    theme_id IN (
      SELECT id FROM core_hub_design_themes
      WHERE is_active = true
    )
  );

CREATE POLICY "Admins podem gerenciar tokens"
  ON core_hub_design_tokens FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid() 
      AND role IN ('superadmin', 'admin')
    )
  );

-- Políticas para core_hub_user_theme_preferences
CREATE POLICY "Usuários veem apenas suas preferências"
  ON core_hub_user_theme_preferences FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Usuários editam apenas suas preferências"
  ON core_hub_user_theme_preferences FOR ALL
  USING (user_id = auth.uid());

-- Políticas para core_hub_design_presets
CREATE POLICY "Presets ativos são públicos"
  ON core_hub_design_presets FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins gerenciam presets"
  ON core_hub_design_presets FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid() 
      AND role IN ('superadmin', 'admin')
    )
  );

-- Políticas para core_hub_design_components
CREATE POLICY "Componentes visíveis se tema visível"
  ON core_hub_design_components FOR SELECT
  USING (
    theme_id IN (
      SELECT id FROM core_hub_design_themes
      WHERE is_active = true
    )
  );

CREATE POLICY "Admins gerenciam componentes"
  ON core_hub_design_components FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid() 
      AND role IN ('superadmin', 'admin')
    )
  );

-- Políticas para core_hub_design_system_settings
CREATE POLICY "Settings são públicas (leitura)"
  ON core_hub_design_system_settings FOR SELECT
  USING (true);

CREATE POLICY "Apenas admins editam settings"
  ON core_hub_design_system_settings FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid() 
      AND role IN ('superadmin', 'admin')
    )
  );

-- =====================================================
-- COMENTÁRIOS
-- =====================================================

COMMENT ON TABLE core_hub_design_themes IS 'Temas de design customizáveis com suporte a herança e escopo multi-tenant completo';
COMMENT ON TABLE core_hub_design_tokens IS 'Tokens individuais de design (cores, espaçamentos, tipografia) por tema';
COMMENT ON TABLE core_hub_design_presets IS 'Presets pré-configurados (modo claro/escuro, compact/spacious)';
COMMENT ON TABLE core_hub_design_components IS 'Estilos customizados para componentes UI específicos';
COMMENT ON TABLE core_hub_user_theme_preferences IS 'Preferências de tema personalizadas por usuário';
COMMENT ON TABLE core_hub_design_system_settings IS 'Configurações globais do sistema de design';

COMMENT ON COLUMN core_hub_design_themes.hub_company_id IS 'Empresa proprietária do tema (FK para core_hub_companies)';
COMMENT ON COLUMN core_hub_design_themes.scope_set_id IS 'Scope set para compartilhar tema entre múltiplas empresas';
COMMENT ON COLUMN core_hub_design_themes.is_global IS 'Se true, tema visível para todas as empresas do sistema';
COMMENT ON COLUMN core_hub_design_themes.effective_scope IS 'Escopo efetivo: global, per_company, per_unit ou hybrid';
