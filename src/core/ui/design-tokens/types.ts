/**
 * Tipos para Sistema de Design Customizável
 * Criado: 04/12/2025
 */

// =====================================================
// TIPOS DE TEMAS
// =====================================================

export type ThemeType = 'system' | 'custom' | 'company' | 'module' | 'user';

export interface DesignTheme {
  id: string;
  name: string;
  slug: string;
  description?: string;
  type: ThemeType;
  
  // Escopo Multi-Tenant (NOVO)
  hub_company_id?: string; // FK para core_hub_companies
  scope_set_id?: string; // FK para core_hub_scope_sets
  is_global: boolean; // Se true, visível para todas empresas
  effective_scope: 'global' | 'per_company' | 'per_unit' | 'hybrid';
  
  // Escopo adicional
  module_id?: string;
  user_id?: string;
  
  // Herança
  parent_theme_id?: string;
  
  // Status
  is_active: boolean;
  is_default: boolean;
  priority: number;
  
  // Metadata
  created_at: string;
  updated_at: string;
  created_by?: string;
}

// =====================================================
// TIPOS DE TOKENS
// =====================================================

export type TokenCategory = 'color' | 'spacing' | 'typography' | 'gradient' | 'shadow' | 'border';

export type ColorSubcategory = 'brand' | 'semantic' | 'neutral' | 'assignment' | 'special';
export type SpacingSubcategory = 'compact' | 'default' | 'comfortable';
export type TypographySubcategory = 'compact' | 'default' | 'large';

export type TokenSubcategory = 
  | ColorSubcategory 
  | SpacingSubcategory 
  | TypographySubcategory 
  | string;

export interface DesignToken {
  id: string;
  theme_id: string;
  category: TokenCategory;
  subcategory?: TokenSubcategory;
  token_name: string;
  token_value: string;
  css_variable?: string;
  description?: string;
  usage_context?: string;
  created_at: string;
  updated_at: string;
}

// =====================================================
// TIPOS DE PRESETS
// =====================================================

export type PresetType = 'mode' | 'density' | 'accessibility' | 'custom';

export interface DesignPreset {
  id: string;
  name: string;
  slug: string;
  description?: string;
  preset_type: PresetType;
  config: Record<string, unknown>;
  thumbnail_url?: string;
  is_system: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// =====================================================
// TIPOS DE COMPONENTES
// =====================================================

export type ComponentType = 
  | 'button' 
  | 'card' 
  | 'input' 
  | 'select' 
  | 'sidebar' 
  | 'header' 
  | 'badge'
  | 'conversation-item'
  | string;

export type ComponentVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'link' | string;

export interface DesignComponent {
  id: string;
  theme_id: string;
  component_type: ComponentType;
  variant?: ComponentVariant;
  base_classes?: string;
  hover_classes?: string;
  active_classes?: string;
  disabled_classes?: string;
  custom_css?: string;
  description?: string;
  preview_url?: string;
  created_at: string;
  updated_at: string;
}

// =====================================================
// PREFERÊNCIAS DO USUÁRIO
// =====================================================

export interface UserThemePreferences {
  id: string;
  user_id: string;
  global_theme_id?: string;
  company_theme_id?: string;
  preset_mode: 'light' | 'dark' | 'auto';
  preset_density: 'compact' | 'default' | 'comfortable';
  custom_overrides: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// =====================================================
// CONFIGURAÇÕES DO SISTEMA
// =====================================================

export interface DesignSystemSettings {
  id: string;
  setting_key: string;
  setting_value: Record<string, unknown>;
  description?: string;
  category?: string;
  created_at: string;
  updated_at: string;
  updated_by?: string;
}

// =====================================================
// TEMA COMPUTADO (RESULTADO FINAL)
// =====================================================

export interface ComputedTheme {
  // Metadata
  id: string;
  name: string;
  slug: string;
  
  // Tokens organizados
  colors: Record<string, string>;
  spacing: Record<string, string>;
  typography: Record<string, string>;
  gradients: Record<string, string>;
  shadows: Record<string, string>;
  borders: Record<string, string>;
  
  // CSS Variables
  cssVariables: Record<string, string>;
  
  // Componentes customizados
  components: Record<string, ComponentStyles>;
  
  // Preset aplicado
  mode: 'light' | 'dark';
  density: 'compact' | 'default' | 'comfortable';
}

export interface ComponentStyles {
  type: ComponentType;
  variant?: ComponentVariant;
  baseClasses: string;
  hoverClasses?: string;
  activeClasses?: string;
  disabledClasses?: string;
  customCss?: string;
}

// =====================================================
// HELPERS E UTILITÁRIOS
// =====================================================

export interface ThemeBuilderOptions {
  themeId?: string;
  inheritFrom?: string;
  mode?: 'light' | 'dark' | 'auto';
  density?: 'compact' | 'default' | 'comfortable';
  customTokens?: Partial<DesignToken>[];
}

export interface ThemeExportData {
  theme: DesignTheme;
  tokens: DesignToken[];
  components: DesignComponent[];
  presets: DesignPreset[];
}

// =====================================================
// QUERY HELPERS
// =====================================================

export interface ThemeQueryFilters {
  type?: ThemeType;
  hub_company_id?: string; // Atualizado para hub_company_id
  scope_set_id?: string; // NOVO
  is_global?: boolean; // NOVO
  module_id?: string;
  user_id?: string;
  is_active?: boolean;
  is_default?: boolean;
}

export interface TokenQueryFilters {
  theme_id?: string;
  category?: TokenCategory;
  subcategory?: TokenSubcategory;
  token_name?: string;
}

