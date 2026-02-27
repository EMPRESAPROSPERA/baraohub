/**
 * useAvailableThemes Hook
 * Hook para listar temas disponíveis para o usuário (multi-tenant)
 * Criado: 04/12/2025
 * Atualizado: 04/12/2025 - Integração com useCompanyScope
 */

import { useCallback, useEffect, useState } from 'react';
import { ThemeService } from '../services/ThemeService';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import type { DesignTheme, ThemeQueryFilters } from '../types';

export interface UseAvailableThemesReturn {
  // Temas disponíveis
  themes: DesignTheme[];
  systemThemes: DesignTheme[];
  companyThemes: DesignTheme[];
  userThemes: DesignTheme[];
  globalThemes: DesignTheme[];
  
  // Estado
  isLoading: boolean;
  error: Error | null;
  
  // Ações
  reload: () => Promise<void>;
  filterThemes: (filters: ThemeQueryFilters) => DesignTheme[];
}

/**
 * Hook para listar todos os temas disponíveis com suporte multi-tenant
 * 
 * @example
 * ```tsx
 * const { themes, systemThemes, companyThemes, globalThemes } = useAvailableThemes();
 * 
 * return (
 *   <select>
 *     <optgroup label="Sistema">
 *       {systemThemes.map(theme => (
 *         <option key={theme.id} value={theme.id}>{theme.name}</option>
 *       ))}
 *     </optgroup>
 *     <optgroup label="Empresa">
 *       {companyThemes.map(theme => (
 *         <option key={theme.id} value={theme.id}>{theme.name}</option>
 *       ))}
 *     </optgroup>
 *   </select>
 * );
 * ```
 */
export function useAvailableThemes(): UseAvailableThemesReturn {
  const { user } = useAuth();
  const { data: companyScopeData } = useCompanyScope();
  const hubCompanyId = companyScopeData?.companyId;
  
  const [themes, setThemes] = useState<DesignTheme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Carregar todos os temas disponíveis
   * Inclui: temas globais + temas da empresa atual
   */
  const loadThemes = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. Carregar temas globais do sistema
      const systemThemes = await ThemeService.listThemes({ 
        type: 'system',
        is_global: true,
      });

      // 2. Carregar todos os temas globais (incluindo módulos)
      const globalThemes = await ThemeService.listThemes({
        is_global: true,
      });

      // 3. Carregar temas da empresa (se houver)
      let companyThemes: DesignTheme[] = [];
      if (hubCompanyId) {
        companyThemes = await ThemeService.listThemes({
          type: 'company',
          hub_company_id: hubCompanyId,
        });
        
        console.log('[useAvailableThemes] Temas da empresa carregados:', {
          hubCompanyId,
          count: companyThemes.length,
        });
      }

      // 4. Carregar temas do usuário (se houver)
      let userThemes: DesignTheme[] = [];
      if (user?.id) {
        userThemes = await ThemeService.listThemes({
          type: 'user',
          user_id: user.id,
        });
      }

      // 5. Combinar todos (remover duplicatas)
      const allThemesMap = new Map<string, DesignTheme>();
      
      [...systemThemes, ...globalThemes, ...companyThemes, ...userThemes].forEach(theme => {
        allThemesMap.set(theme.id, theme);
      });
      
      const allThemes = Array.from(allThemesMap.values())
        .sort((a, b) => b.priority - a.priority);

      setThemes(allThemes);
      
      console.log('[useAvailableThemes] Temas carregados:', {
        total: allThemes.length,
        system: systemThemes.length,
        global: globalThemes.length,
        company: companyThemes.length,
        user: userThemes.length,
      });
    } catch (err) {
      console.error('[useAvailableThemes] Erro ao carregar temas:', err);
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, hubCompanyId]);

  /**
   * Filtrar temas
   */
  const filterThemes = useCallback((filters: ThemeQueryFilters): DesignTheme[] => {
    return themes.filter(theme => {
      if (filters.type && theme.type !== filters.type) return false;
      if (filters.hub_company_id && theme.hub_company_id !== filters.hub_company_id) return false;
      if (filters.scope_set_id && theme.scope_set_id !== filters.scope_set_id) return false;
      if (filters.is_global !== undefined && theme.is_global !== filters.is_global) return false;
      if (filters.module_id && theme.module_id !== filters.module_id) return false;
      if (filters.user_id && theme.user_id !== filters.user_id) return false;
      if (filters.is_active !== undefined && theme.is_active !== filters.is_active) return false;
      if (filters.is_default !== undefined && theme.is_default !== filters.is_default) return false;
      return true;
    });
  }, [themes]);

  // Separar por tipo
  const systemThemes = filterThemes({ type: 'system' });
  const companyThemes = filterThemes({ type: 'company', hub_company_id: hubCompanyId });
  const userThemes = filterThemes({ type: 'user', user_id: user?.id });
  const globalThemes = filterThemes({ is_global: true });

  /**
   * Carregar ao montar e quando empresa mudar
   */
  useEffect(() => {
    loadThemes();
  }, [loadThemes]);

  return {
    themes,
    systemThemes,
    companyThemes,
    userThemes,
    globalThemes,
    isLoading,
    error,
    reload: loadThemes,
    filterThemes,
  };
}
