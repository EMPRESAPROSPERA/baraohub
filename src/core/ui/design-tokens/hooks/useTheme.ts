/**
 * useTheme Hook
 * Hook para gerenciar e aplicar temas customizados com suporte multi-tenant
 * Criado: 04/12/2025
 * Atualizado: 04/12/2025 - Integração com useCompanyScope
 */

import { useState, useEffect, useCallback } from 'react';
import { ThemeService } from '../services/ThemeService';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import type { ComputedTheme, UserThemePreferences } from '../types';

export interface UseThemeReturn {
  // Estado do tema
  theme: ComputedTheme | null;
  isLoading: boolean;
  error: Error | null;
  
  // Preferências do usuário
  preferences: UserThemePreferences | null;
  
  // Ações
  loadTheme: (themeId: string) => Promise<void>;
  applyTheme: (themeId: string) => Promise<void>;
  reloadTheme: () => Promise<void>;
  
  // Preferências
  setMode: (mode: 'light' | 'dark' | 'auto') => Promise<void>;
  setDensity: (density: 'compact' | 'default' | 'comfortable') => Promise<void>;
  savePreferences: (prefs: Partial<UserThemePreferences>) => Promise<void>;
}

/**
 * Hook para gerenciar temas customizados com suporte multi-tenant
 * 
 * @example
 * ```tsx
 * const { theme, setMode, setDensity } = useTheme();
 * 
 * // Alterar modo
 * setMode('dark');
 * 
 * // Alterar densidade
 * setDensity('compact');
 * ```
 */
export function useTheme(): UseThemeReturn {
  const { user } = useAuth();
  const { data: companyScopeData } = useCompanyScope();
  const hubCompanyId = companyScopeData?.companyId;
  
  const [theme, setTheme] = useState<ComputedTheme | null>(null);
  const [preferences, setPreferences] = useState<UserThemePreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [currentThemeId, setCurrentThemeId] = useState<string | null>(null);

  /**
   * Carregar preferências do usuário
   * Integra com empresa atual do useCompanyScope
   */
  const loadUserPreferences = useCallback(async () => {
    if (!user?.id) return null;

    try {
      const prefs = await ThemeService.getUserPreferences(user.id);
      
      // Se não tem tema selecionado, tentar usar tema padrão da empresa
      if (!prefs?.global_theme_id && hubCompanyId) {
        const companyTheme = await ThemeService.getCompanyDefaultTheme(hubCompanyId);
        if (companyTheme) {
          console.log('[useTheme] Usando tema padrão da empresa:', companyTheme.name);
          return { 
            ...prefs, 
            company_theme_id: companyTheme.id 
          };
        }
      }
      
      setPreferences(prefs);
      return prefs;
    } catch (err) {
      console.error('[useTheme] Erro ao carregar preferências:', err);
      return null;
    }
  }, [user?.id, hubCompanyId]);

  /**
   * Carregar e aplicar tema
   */
  const loadTheme = useCallback(async (themeId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      // Carregar preferências (se houver usuário)
      const prefs = await loadUserPreferences();

      // Computar tema
      const computedTheme = await ThemeService.computeTheme(themeId, prefs || undefined);
      
      if (!computedTheme) {
        throw new Error(`Tema não encontrado: ${themeId}`);
      }

      setTheme(computedTheme);
      setCurrentThemeId(themeId);

      console.log('[useTheme] Tema carregado:', {
        name: computedTheme.name,
        hubCompanyId,
        mode: computedTheme.mode,
        density: computedTheme.density,
      });
    } catch (err) {
      console.error('[useTheme] Erro ao carregar tema:', err);
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [loadUserPreferences, hubCompanyId]);

  /**
   * Aplicar tema ao DOM
   */
  const applyTheme = useCallback(async (themeId: string) => {
    await loadTheme(themeId);
  }, [loadTheme]);

  /**
   * Recarregar tema atual
   */
  const reloadTheme = useCallback(async () => {
    if (!currentThemeId) {
      console.warn('[useTheme] Nenhum tema atual para recarregar');
      return;
    }
    await loadTheme(currentThemeId);
  }, [currentThemeId, loadTheme]);

  /**
   * Alterar modo (light/dark)
   */
  const setMode = useCallback(async (mode: 'light' | 'dark' | 'auto') => {
    if (!user?.id) {
      console.warn('[useTheme] Usuário não autenticado');
      return;
    }

    try {
      const updated = await ThemeService.saveUserPreferences(user.id, {
        preset_mode: mode,
      });

      if (updated) {
        setPreferences(updated);
        await reloadTheme();
      }
    } catch (err) {
      console.error('[useTheme] Erro ao alterar modo:', err);
      setError(err as Error);
    }
  }, [user?.id, reloadTheme]);

  /**
   * Alterar densidade
   */
  const setDensity = useCallback(async (density: 'compact' | 'default' | 'comfortable') => {
    if (!user?.id) {
      console.warn('[useTheme] Usuário não autenticado');
      return;
    }

    try {
      const updated = await ThemeService.saveUserPreferences(user.id, {
        preset_density: density,
      });

      if (updated) {
        setPreferences(updated);
        await reloadTheme();
      }
    } catch (err) {
      console.error('[useTheme] Erro ao alterar densidade:', err);
      setError(err as Error);
    }
  }, [user?.id, reloadTheme]);

  /**
   * Salvar preferências customizadas
   */
  const savePreferences = useCallback(async (prefs: Partial<UserThemePreferences>) => {
    if (!user?.id) {
      console.warn('[useTheme] Usuário não autenticado');
      return;
    }

    try {
      const updated = await ThemeService.saveUserPreferences(user.id, prefs);

      if (updated) {
        setPreferences(updated);
        await reloadTheme();
      }
    } catch (err) {
      console.error('[useTheme] Erro ao salvar preferências:', err);
      setError(err as Error);
    }
  }, [user?.id, reloadTheme]);

  /**
   * Inicializar tema ao montar
   * Carrega tema baseado em: preferências do usuário → tema da empresa → tema global
   */
  useEffect(() => {
    const initialize = async () => {
      try {
        // Carregar preferências do usuário
        const prefs = await loadUserPreferences();

        // Determinar qual tema carregar
        let themeId: string;

        if (prefs?.global_theme_id) {
          // 1. Usar tema selecionado pelo usuário
          themeId = prefs.global_theme_id;
          console.log('[useTheme] Usando tema do usuário:', themeId);
        } else if (prefs?.company_theme_id) {
          // 2. Usar tema padrão da empresa
          themeId = prefs.company_theme_id;
          console.log('[useTheme] Usando tema da empresa:', themeId);
        } else {
          // 3. Usar tema global padrão (fallback)
          const defaultTheme = await ThemeService.getDefaultTheme(hubCompanyId);
          if (!defaultTheme) {
            throw new Error('Tema padrão não encontrado');
          }
          themeId = defaultTheme.id;
          console.log('[useTheme] Usando tema padrão global:', defaultTheme.name);
        }

        // Carregar tema
        await loadTheme(themeId);
      } catch (err) {
        console.error('[useTheme] Erro na inicialização:', err);
        setError(err as Error);
        setIsLoading(false);
      }
    };

    initialize();
  }, [loadTheme, loadUserPreferences, hubCompanyId]);

  /**
   * Aplicar tema ao DOM quando mudar
   * GLOBAL: CSS Variables aplicadas ao :root afetam todo o site
   */
  useEffect(() => {
    if (theme) {
      ThemeService.applyThemeToDom(theme);
    }
    
    // Cleanup: remover tema ao desmontar
    return () => {
      // Não remover tema ao desmontar, apenas em casos específicos
      // ThemeService.removeThemeFromDom();
    };
  }, [theme]);

  /**
   * Reagir a mudança de empresa
   * Quando usuário troca de empresa, recarregar tema
   */
  useEffect(() => {
    if (hubCompanyId && currentThemeId) {
      console.log('[useTheme] Empresa mudou, recarregando tema...');
      reloadTheme();
    }
  }, [hubCompanyId]); // Não incluir reloadTheme para evitar loop

  return {
    theme,
    isLoading,
    error,
    preferences,
    loadTheme,
    applyTheme,
    reloadTheme,
    setMode,
    setDensity,
    savePreferences,
  };
}
