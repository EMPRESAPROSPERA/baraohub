-- =====================================================
-- SEED: Sistema de Design Multi-Tenant - Dados Iniciais
-- Criado: 04/12/2025
-- Atualizado: 04/12/2025
-- 
-- Popula o sistema com temas padrão e tokens base
-- =====================================================

-- =====================================================
-- TEMAS PADRÃO DO SISTEMA
-- =====================================================
INSERT INTO core_hub_design_themes (
  id, 
  name, 
  slug, 
  description, 
  type, 
  is_global, 
  effective_scope, 
  is_active, 
  is_default, 
  priority
)
VALUES 
  (
    '00000000-0000-0000-0000-000000000001',
    'Sistema Padrão',
    'system-default',
    'Tema padrão do sistema com design moderno e profissional',
    'system',
    true, -- GLOBAL: visível para todas as empresas
    'global',
    true,
    true,
    100
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'Atendimento Live',
    'atendimento-live',
    'Tema específico para o módulo de Atendimento Live com cores semânticas',
    'module',
    true, -- GLOBAL: disponível para todos os módulos de atendimento
    'global',
    true,
    false,
    80
  );

-- =====================================================
-- DESIGN TOKENS - CORES PRIMÁRIAS (Sistema Padrão)
-- =====================================================
INSERT INTO core_hub_design_tokens (theme_id, category, subcategory, token_name, token_value, css_variable, description, usage_context)
VALUES
  -- Cores Principais
  ('00000000-0000-0000-0000-000000000001', 'color', 'brand', 'primary', 'hsl(217 91% 60%)', '--color-primary', 'Cor primária do sistema', 'Botões principais, links, elementos destacados'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'brand', 'primary-foreground', 'hsl(0 0% 100%)', '--color-primary-foreground', 'Texto sobre cor primária', 'Texto em botões primários'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'brand', 'secondary', 'hsl(210 40% 96%)', '--color-secondary', 'Cor secundária', 'Botões secundários, backgrounds sutis'),
  
  -- Cores Neutras
  ('00000000-0000-0000-0000-000000000001', 'color', 'neutral', 'background', 'hsl(0 0% 100%)', '--color-background', 'Background principal', 'Fundo de páginas'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'neutral', 'foreground', 'hsl(222 47% 11%)', '--color-foreground', 'Texto principal', 'Textos gerais'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'neutral', 'muted', 'hsl(210 40% 96%)', '--color-muted', 'Elementos sutis', 'Backgrounds secundários'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'neutral', 'muted-foreground', 'hsl(215 16% 47%)', '--color-muted-foreground', 'Texto secundário', 'Textos de menor importância'),
  
  -- Cores Semânticas
  ('00000000-0000-0000-0000-000000000001', 'color', 'semantic', 'success', 'hsl(142 76% 36%)', '--color-success', 'Sucesso', 'Mensagens de sucesso, estados positivos'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'semantic', 'warning', 'hsl(45 93% 47%)', '--color-warning', 'Aviso', 'Alertas, atenção necessária'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'semantic', 'danger', 'hsl(0 84% 60%)', '--color-danger', 'Erro/Perigo', 'Erros, ações destrutivas'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'semantic', 'info', 'hsl(217 91% 60%)', '--color-info', 'Informação', 'Mensagens informativas'),
  
  -- Bordas
  ('00000000-0000-0000-0000-000000000001', 'color', 'neutral', 'border', 'hsl(214 32% 91%)', '--color-border', 'Borda padrão', 'Bordas de cards, inputs'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'neutral', 'input', 'hsl(214 32% 91%)', '--color-input', 'Borda de input', 'Bordas de campos de formulário'),
  
  -- Cards
  ('00000000-0000-0000-0000-000000000001', 'color', 'neutral', 'card', 'hsl(0 0% 100%)', '--color-card', 'Background de card', 'Fundo de cards'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'neutral', 'card-foreground', 'hsl(222 47% 11%)', '--color-card-foreground', 'Texto em card', 'Texto em cards');

-- =====================================================
-- DESIGN TOKENS - CORES ESPECÍFICAS (Atendimento Live)
-- =====================================================
INSERT INTO core_hub_design_tokens (theme_id, category, subcategory, token_name, token_value, css_variable, description, usage_context)
VALUES
  -- Cores de Atribuição
  ('00000000-0000-0000-0000-000000000002', 'color', 'assignment', 'assigned', 'hsl(142 76% 36%)', '--color-assigned', 'Conversa atribuída', 'Cards de conversas atribuídas a atendentes'),
  ('00000000-0000-0000-0000-000000000002', 'color', 'assignment', 'assigned-light', 'hsl(142 76% 36% / 0.1)', '--color-assigned-light', 'Background de atribuído', 'Background de badges e cards atribuídos'),
  ('00000000-0000-0000-0000-000000000002', 'color', 'assignment', 'free', 'hsl(0 84% 60%)', '--color-free', 'Conversa livre', 'Cards de conversas na fila (não atribuídas)'),
  ('00000000-0000-0000-0000-000000000002', 'color', 'assignment', 'free-light', 'hsl(0 84% 60% / 0.1)', '--color-free-light', 'Background de livre', 'Background de badges e cards livres'),
  ('00000000-0000-0000-0000-000000000002', 'color', 'assignment', 'pending', 'hsl(45 93% 47%)', '--color-pending', 'Conversa pendente', 'Conversas aguardando ação'),
  
  -- Cores Especiais
  ('00000000-0000-0000-0000-000000000002', 'color', 'special', 'lavender', 'hsl(270 60% 70%)', '--color-lavender', 'Lavanda', 'Badges de não lidas, destaques'),
  ('00000000-0000-0000-0000-000000000002', 'color', 'special', 'pastel-blue', 'hsl(210 100% 85%)', '--color-pastel-blue', 'Azul pastel', 'Avatares de grupos'),
  
  -- Herdar cores base do sistema
  ('00000000-0000-0000-0000-000000000002', 'color', 'brand', 'primary', 'hsl(217 91% 60%)', '--color-primary', 'Cor primária', 'Herda do sistema padrão'),
  ('00000000-0000-0000-0000-000000000002', 'color', 'neutral', 'background', 'hsl(0 0% 100%)', '--color-background', 'Background', 'Herda do sistema padrão');

-- =====================================================
-- DESIGN TOKENS - ESPAÇAMENTO
-- =====================================================
INSERT INTO core_hub_design_tokens (theme_id, category, subcategory, token_name, token_value, css_variable, description, usage_context)
VALUES
  -- Compact Mode
  ('00000000-0000-0000-0000-000000000001', 'spacing', 'compact', 'page-padding', '1rem', '--spacing-page-compact', 'Padding de página compacta', 'Modo compact'),
  ('00000000-0000-0000-0000-000000000001', 'spacing', 'compact', 'header-padding', '1rem 1.5rem', '--spacing-header-compact', 'Padding de header compacto', 'Headers em modo compact'),
  ('00000000-0000-0000-0000-000000000001', 'spacing', 'compact', 'card-padding', '0.5rem', '--spacing-card-compact', 'Padding de card compacto', 'Cards em modo compact'),
  ('00000000-0000-0000-0000-000000000001', 'spacing', 'compact', 'button-padding', '0.375rem 0.75rem', '--spacing-button-compact', 'Padding de botão compacto', 'Botões em modo compact'),
  
  -- Default Mode
  ('00000000-0000-0000-0000-000000000001', 'spacing', 'default', 'page-padding', '1.5rem', '--spacing-page-default', 'Padding de página padrão', 'Modo default'),
  ('00000000-0000-0000-0000-000000000001', 'spacing', 'default', 'header-padding', '1.5rem 2rem', '--spacing-header-default', 'Padding de header padrão', 'Headers em modo default'),
  ('00000000-0000-0000-0000-000000000001', 'spacing', 'default', 'card-padding', '1rem', '--spacing-card-default', 'Padding de card padrão', 'Cards em modo default'),
  ('00000000-0000-0000-0000-000000000001', 'spacing', 'default', 'button-padding', '0.5rem 1rem', '--spacing-button-default', 'Padding de botão padrão', 'Botões em modo default');

-- =====================================================
-- DESIGN TOKENS - TIPOGRAFIA
-- =====================================================
INSERT INTO core_hub_design_tokens (theme_id, category, subcategory, token_name, token_value, css_variable, description, usage_context)
VALUES
  -- Compact Mode
  ('00000000-0000-0000-0000-000000000001', 'typography', 'compact', 'page-title', '1.125rem', '--font-size-page-title-compact', 'Título de página compacto', 'h1 em modo compact'),
  ('00000000-0000-0000-0000-000000000001', 'typography', 'compact', 'section-title', '1rem', '--font-size-section-title-compact', 'Título de seção compacto', 'h2 em modo compact'),
  ('00000000-0000-0000-0000-000000000001', 'typography', 'compact', 'card-title', '0.75rem', '--font-size-card-title-compact', 'Título de card compacto', 'h3 em modo compact'),
  ('00000000-0000-0000-0000-000000000001', 'typography', 'compact', 'body', '0.875rem', '--font-size-body-compact', 'Texto corpo compacto', 'Textos gerais'),
  ('00000000-0000-0000-0000-000000000001', 'typography', 'compact', 'small', '0.75rem', '--font-size-small-compact', 'Texto pequeno', 'Textos secundários'),
  
  -- Default Mode
  ('00000000-0000-0000-0000-000000000001', 'typography', 'default', 'page-title', '1.5rem', '--font-size-page-title-default', 'Título de página padrão', 'h1 em modo default'),
  ('00000000-0000-0000-0000-000000000001', 'typography', 'default', 'section-title', '1.25rem', '--font-size-section-title-default', 'Título de seção padrão', 'h2 em modo default'),
  ('00000000-0000-0000-0000-000000000001', 'typography', 'default', 'card-title', '0.875rem', '--font-size-card-title-default', 'Título de card padrão', 'h3 em modo default'),
  ('00000000-0000-0000-0000-000000000001', 'typography', 'default', 'body', '1rem', '--font-size-body-default', 'Texto corpo padrão', 'Textos gerais'),
  ('00000000-0000-0000-0000-000000000001', 'typography', 'default', 'small', '0.875rem', '--font-size-small-default', 'Texto pequeno', 'Textos secundários');

-- =====================================================
-- DESIGN TOKENS - GRADIENTES
-- =====================================================
INSERT INTO core_hub_design_tokens (theme_id, category, subcategory, token_name, token_value, css_variable, description, usage_context)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'gradient', 'modern', 'page-background', 'linear-gradient(135deg, hsl(210 100% 97%) 0%, hsl(0 0% 100%) 50%, hsl(270 100% 98%) 100%)', '--gradient-page-bg', 'Gradiente de fundo de página', 'Background de páginas principais'),
  ('00000000-0000-0000-0000-000000000001', 'gradient', 'modern', 'card-background', 'linear-gradient(135deg, hsl(0 0% 100%) 0%, hsl(210 40% 98%) 100%)', '--gradient-card-bg', 'Gradiente de card', 'Background de cards'),
  ('00000000-0000-0000-0000-000000000001', 'gradient', 'modern', 'button-primary', 'linear-gradient(135deg, hsl(217 91% 60%) 0%, hsl(262 83% 58%) 100%)', '--gradient-button-primary', 'Gradiente de botão primário', 'Botões principais'),
  ('00000000-0000-0000-0000-000000000001', 'gradient', 'text', 'primary', 'linear-gradient(135deg, hsl(217 91% 60%) 0%, hsl(262 83% 58%) 100%)', '--gradient-text-primary', 'Gradiente de texto', 'Títulos com gradiente');

-- =====================================================
-- PRESETS
-- =====================================================
INSERT INTO core_hub_design_presets (name, slug, description, preset_type, config, is_system, is_active)
VALUES
  (
    'Modo Claro',
    'light-mode',
    'Tema claro para uso diurno',
    'mode',
    '{"background": "hsl(0 0% 100%)", "foreground": "hsl(222 47% 11%)", "isDark": false}'::jsonb,
    true,
    true
  ),
  (
    'Modo Escuro',
    'dark-mode',
    'Tema escuro para uso noturno',
    'mode',
    '{"background": "hsl(222 47% 11%)", "foreground": "hsl(210 40% 98%)", "isDark": true}'::jsonb,
    true,
    true
  ),
  (
    'Modo Compacto',
    'compact-density',
    'Interface compacta com menos espaçamento',
    'density',
    '{"spacing": "compact", "fontSize": "compact", "padding": "compact"}'::jsonb,
    true,
    true
  ),
  (
    'Modo Padrão',
    'default-density',
    'Interface com espaçamento padrão',
    'density',
    '{"spacing": "default", "fontSize": "default", "padding": "default"}'::jsonb,
    true,
    true
  ),
  (
    'Alto Contraste',
    'high-contrast',
    'Tema com alto contraste para acessibilidade',
    'accessibility',
    '{"contrast": "high", "boldText": true, "largeFonts": true}'::jsonb,
    true,
    true
  );

-- =====================================================
-- CONFIGURAÇÕES GLOBAIS
-- =====================================================
INSERT INTO core_hub_design_system_settings (setting_key, setting_value, description, category)
VALUES
  (
    'enable_custom_themes',
    '{"enabled": true}'::jsonb,
    'Permitir temas customizados por usuários',
    'global'
  ),
  (
    'enable_dark_mode',
    '{"enabled": true, "autoSwitch": false, "switchTime": "18:00"}'::jsonb,
    'Configurações de modo escuro',
    'global'
  ),
  (
    'default_density',
    '{"mode": "default"}'::jsonb,
    'Densidade padrão da interface',
    'global'
  ),
  (
    'animation_speed',
    '{"duration": 200, "easing": "ease"}'::jsonb,
    'Velocidade das animações (ms)',
    'global'
  );

-- =====================================================
-- COMENTÁRIOS
-- =====================================================
COMMENT ON TABLE core_hub_design_themes IS 'Dados populados com temas padrão do sistema e atendimento (multi-tenant)';
COMMENT ON TABLE core_hub_design_tokens IS 'Tokens de design populados com cores, espaçamentos e tipografia';
COMMENT ON TABLE core_hub_design_presets IS 'Presets do sistema (claro/escuro, compact/default)';
