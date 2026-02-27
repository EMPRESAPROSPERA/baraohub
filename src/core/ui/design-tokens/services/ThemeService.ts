/**
 * Theme Service - Gerenciamento de Temas Multi-Tenant
 * Serviço para gerenciar temas customizados do banco de dados
 * Criado: 04/12/2025
 * Atualizado: 04/12/2025 - Suporte multi-tenant completo
 */

import { supabase } from '@/core/lib/supabase';
import type {
  ComputedTheme,
  DesignComponent,
  DesignPreset,
  DesignTheme,
  DesignToken,
  ThemeQueryFilters,
  TokenQueryFilters,
  UserThemePreferences,
} from '../types';

export class ThemeService {
  // =====================================================
  // TEMAS
  // =====================================================

  /**
   * Listar todos os temas ativos
   * Suporta multi-tenant: retorna temas globais + temas da empresa
   */
  static async listThemes(filters?: ThemeQueryFilters): Promise<DesignTheme[]> {
    let query = supabase
      .from('core_hub_design_themes')
      .select('*')
      .eq('is_active', true)
      .order('priority', { ascending: false });

    if (filters) {
      // Se especificou empresa, incluir temas globais + temas da empresa
      if (filters.hub_company_id) {
        query = query.or(`is_global.eq.true,hub_company_id.eq.${filters.hub_company_id}`);
      }
      
      // Outros filtros
      if (filters.type) query = query.eq('type', filters.type);
      if (filters.scope_set_id) query = query.eq('scope_set_id', filters.scope_set_id);
      if (filters.is_global !== undefined) query = query.eq('is_global', filters.is_global);
      if (filters.module_id) query = query.eq('module_id', filters.module_id);
      if (filters.user_id) query = query.eq('user_id', filters.user_id);
      if (filters.is_default !== undefined) query = query.eq('is_default', filters.is_default);
    }

    const { data, error } = await query;

    if (error) {
      console.error('[ThemeService] Erro ao listar temas:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Obter tema por ID
   */
  static async getTheme(id: string): Promise<DesignTheme | null> {
    const { data, error } = await supabase
      .from('core_hub_design_themes')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('[ThemeService] Erro ao obter tema:', error);
      return null;
    }

    return data;
  }

  /**
   * Obter tema padrão (global ou da empresa)
   */
  static async getDefaultTheme(hubCompanyId?: string): Promise<DesignTheme | null> {
    let query = supabase
      .from('core_hub_design_themes')
      .select('*')
      .eq('is_default', true)
      .eq('is_active', true);

    // Se especificou empresa, tentar tema padrão da empresa primeiro
    if (hubCompanyId) {
      query = query.eq('hub_company_id', hubCompanyId);
      
      const { data: companyTheme } = await query.single();
      if (companyTheme) return companyTheme;
    }

    // Fallback: tema padrão global
    const { data, error } = await supabase
      .from('core_hub_design_themes')
      .select('*')
      .eq('is_default', true)
      .eq('is_global', true)
      .eq('is_active', true)
      .single();

    if (error) {
      console.error('[ThemeService] Erro ao obter tema padrão:', error);
      return null;
    }

    return data;
  }

  /**
   * Obter tema padrão da empresa
   */
  static async getCompanyDefaultTheme(hubCompanyId: string): Promise<DesignTheme | null> {
    const { data, error } = await supabase
      .from('core_hub_design_themes')
      .select('*')
      .eq('hub_company_id', hubCompanyId)
      .eq('is_default', true)
      .eq('is_active', true)
      .single();

    if (error) {
      // Se não tem tema padrão da empresa, retornar tema global
      return this.getDefaultTheme();
    }

    return data;
  }

  /**
   * Listar temas por scope set
   */
  static async listThemesByScope(scopeSetId: string): Promise<DesignTheme[]> {
    const { data, error } = await supabase
      .from('core_hub_design_themes')
      .select('*')
      .eq('scope_set_id', scopeSetId)
      .eq('is_active', true)
      .order('priority', { ascending: false });

    if (error) {
      console.error('[ThemeService] Erro ao listar temas por scope:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Criar novo tema
   */
  static async createTheme(theme: Partial<DesignTheme>): Promise<DesignTheme | null> {
    const { data, error } = await supabase
      .from('core_hub_design_themes')
      .insert([theme])
      .select()
      .single();

    if (error) {
      console.error('[ThemeService] Erro ao criar tema:', error);
      throw error;
    }

    return data;
  }

  /**
   * Atualizar tema existente
   */
  static async updateTheme(id: string, updates: Partial<DesignTheme>): Promise<DesignTheme | null> {
    const { data, error } = await supabase
      .from('core_hub_design_themes')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[ThemeService] Erro ao atualizar tema:', error);
      throw error;
    }

    return data;
  }

  /**
   * Deletar tema
   */
  static async deleteTheme(id: string): Promise<boolean> {
    const { error } = await supabase
      .from('core_hub_design_themes')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[ThemeService] Erro ao deletar tema:', error);
      return false;
    }

    return true;
  }

  // =====================================================
  // TOKENS
  // =====================================================

  /**
   * Listar tokens de um tema
   */
  static async listTokens(filters: TokenQueryFilters): Promise<DesignToken[]> {
    let query = supabase.from('core_hub_design_tokens').select('*');

    if (filters.theme_id) query = query.eq('theme_id', filters.theme_id);
    if (filters.category) query = query.eq('category', filters.category);
    if (filters.subcategory) query = query.eq('subcategory', filters.subcategory);
    if (filters.token_name) query = query.eq('token_name', filters.token_name);

    const { data, error } = await query.order('category').order('token_name');

    if (error) {
      console.error('[ThemeService] Erro ao listar tokens:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Criar novo token
   */
  static async createToken(token: Partial<DesignToken>): Promise<DesignToken | null> {
    const { data, error } = await supabase
      .from('core_hub_design_tokens')
      .insert([token])
      .select()
      .single();

    if (error) {
      console.error('[ThemeService] Erro ao criar token:', error);
      throw error;
    }

    return data;
  }

  /**
   * Atualizar token
   */
  static async updateToken(id: string, updates: Partial<DesignToken>): Promise<DesignToken | null> {
    const { data, error} = await supabase
      .from('core_hub_design_tokens')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[ThemeService] Erro ao atualizar token:', error);
      throw error;
    }

    return data;
  }

  // =====================================================
  // PRESETS
  // =====================================================

  /**
   * Listar presets ativos
   */
  static async listPresets(): Promise<DesignPreset[]> {
    const { data, error } = await supabase
      .from('core_hub_design_presets')
      .select('*')
      .eq('is_active', true)
      .order('preset_type');

    if (error) {
      console.error('[ThemeService] Erro ao listar presets:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Obter preset por slug
   */
  static async getPresetBySlug(slug: string): Promise<DesignPreset | null> {
    const { data, error } = await supabase
      .from('core_hub_design_presets')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error) {
      console.error('[ThemeService] Erro ao obter preset:', error);
      return null;
    }

    return data;
  }

  // =====================================================
  // COMPONENTES
  // =====================================================

  /**
   * Listar componentes de um tema
   */
  static async listComponents(themeId: string): Promise<DesignComponent[]> {
    const { data, error } = await supabase
      .from('core_hub_design_components')
      .select('*')
      .eq('theme_id', themeId)
      .order('component_type');

    if (error) {
      console.error('[ThemeService] Erro ao listar componentes:', error);
      throw error;
    }

    return data || [];
  }

  // =====================================================
  // PREFERÊNCIAS DO USUÁRIO
  // =====================================================

  /**
   * Obter preferências de tema do usuário
   */
  static async getUserPreferences(userId: string): Promise<UserThemePreferences | null> {
    const { data, error } = await supabase
      .from('core_hub_user_theme_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = not found
      console.error('[ThemeService] Erro ao obter preferências:', error);
      return null;
    }

    return data;
  }

  /**
   * Salvar preferências de tema do usuário
   */
  static async saveUserPreferences(
    userId: string,
    preferences: Partial<UserThemePreferences>
  ): Promise<UserThemePreferences | null> {
    const { data, error } = await supabase
      .from('core_hub_user_theme_preferences')
      .upsert({
        user_id: userId,
        ...preferences,
      })
      .select()
      .single();

    if (error) {
      console.error('[ThemeService] Erro ao salvar preferências:', error);
      throw error;
    }

    return data;
  }

  // =====================================================
  // TEMA COMPUTADO (RESOLVER HERANÇA E APLICAR PRESETS)
  // =====================================================

  /**
   * Computar tema final com herança e presets aplicados
   */
  static async computeTheme(
    themeId: string,
    preferences?: Partial<UserThemePreferences>
  ): Promise<ComputedTheme | null> {
    // 1. Obter tema principal
    const theme = await this.getTheme(themeId);
    if (!theme) return null;

    // 2. Obter tokens do tema
    const tokens = await this.listTokens({ theme_id: themeId });

    // 3. Se tem tema pai, herdar tokens
    let allTokens = [...tokens];
    if (theme.parent_theme_id) {
      const parentTokens = await this.listTokens({ theme_id: theme.parent_theme_id });
      // Merge: tokens filhos sobrescrevem pais
      const tokenMap = new Map(parentTokens.map(t => [`${t.category}_${t.subcategory}_${t.token_name}`, t]));
      tokens.forEach(t => tokenMap.set(`${t.category}_${t.subcategory}_${t.token_name}`, t));
      allTokens = Array.from(tokenMap.values());
    }

    // 4. Organizar tokens por categoria
    const computed: ComputedTheme = {
      id: theme.id,
      name: theme.name,
      slug: theme.slug,
      colors: {},
      spacing: {},
      typography: {},
      gradients: {},
      shadows: {},
      borders: {},
      cssVariables: {},
      components: {},
      mode: (preferences?.preset_mode === 'auto' ? 'light' : (preferences?.preset_mode || 'light')) as 'light' | 'dark',
      density: preferences?.preset_density || 'default',
    };

    allTokens.forEach(token => {
      const key = token.subcategory 
        ? `${token.subcategory}-${token.token_name}`
        : token.token_name;

      switch (token.category) {
        case 'color':
          computed.colors[key] = token.token_value;
          break;
        case 'spacing':
          computed.spacing[key] = token.token_value;
          break;
        case 'typography':
          computed.typography[key] = token.token_value;
          break;
        case 'gradient':
          computed.gradients[key] = token.token_value;
          break;
        case 'shadow':
          computed.shadows[key] = token.token_value;
          break;
        case 'border':
          computed.borders[key] = token.token_value;
          break;
      }

      if (token.css_variable) {
        computed.cssVariables[token.css_variable] = token.token_value;
      }
    });

    // 5. Aplicar presets (modo e densidade)
    if (preferences?.preset_mode) {
      const modePreset = await this.getPresetBySlug(`${preferences.preset_mode}-mode`);
      if (modePreset) {
        Object.entries(modePreset.config).forEach(([key, value]) => {
          computed.colors[key] = value as string;
        });
      }
    }

    return computed;
  }

  // =====================================================
  // APLICAR TEMA AO DOM (CSS VARIABLES GLOBAIS)
  // =====================================================

  /**
   * Aplicar tema computado ao DOM via CSS Variables
   * GLOBAL: Afeta todo o site
   */
  static applyThemeToDom(theme: ComputedTheme): void {
    const root = document.documentElement;

    // Aplicar CSS variables GLOBALMENTE ao :root
    Object.entries(theme.cssVariables).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });

    // Aplicar modo (light/dark) - afeta todo o site
    root.classList.remove('light', 'dark');
    root.classList.add(theme.mode);

    // Aplicar densidade - afeta todo o site
    root.setAttribute('data-density', theme.density);
    root.setAttribute('data-theme-id', theme.id);
    root.setAttribute('data-theme-name', theme.slug);

    // Disparar evento global para componentes reagirem
    window.dispatchEvent(new CustomEvent('theme-changed', { 
      detail: theme 
    }));

    console.log('[ThemeService] ✅ Tema aplicado GLOBALMENTE:', {
      name: theme.name,
      mode: theme.mode,
      density: theme.density,
      variablesCount: Object.keys(theme.cssVariables).length,
    });
  }

  /**
   * Remover tema do DOM
   */
  static removeThemeFromDom(): void {
    const root = document.documentElement;
    
    // Remover atributos
    root.removeAttribute('data-density');
    root.removeAttribute('data-theme-id');
    root.removeAttribute('data-theme-name');
    
    // Resetar para modo claro
    root.classList.remove('light', 'dark');
    root.classList.add('light');
    
    console.log('[ThemeService] Tema removido do DOM');
  }
}
