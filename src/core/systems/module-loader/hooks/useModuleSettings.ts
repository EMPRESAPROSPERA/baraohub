// @ts-nocheck
/**
 * Hook para carregar páginas de configuração dos módulos
 */

import { useMemo } from 'react';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';
import { getSettingsPages } from '../moduleLoader';
import { SettingsByCategory, SettingsPageConfig } from '../types';

export interface UseModuleSettingsResult {
  settingsPages: SettingsPageConfig[];
  settingsByCategory: SettingsByCategory;
  categories: string[];
  isLoading: boolean;
}

/**
 * Hook que retorna páginas de configuração baseado nos módulos registrados
 * e nas permissões do usuário atual
 */
export function useModuleSettings(): UseModuleSettingsResult {
  const { data: permissions, isLoading } = useUserPermissions();

  const settingsPages = useMemo(() => {
    if (isLoading || !permissions) {
      return [];
    }

    return getSettingsPages(permissions);
  }, [permissions, isLoading]);

  // Agrupar settings por categoria
  const settingsByCategory = useMemo(() => {
    const grouped: SettingsByCategory = {};
    
    settingsPages.forEach((setting) => {
      const category = setting.category || 'Outros';
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(setting);
    });

    // Ordenar settings dentro de cada categoria por order
    Object.keys(grouped).forEach((category) => {
      grouped[category].sort((a, b) => (a.order || 0) - (b.order || 0));
    });

    return grouped;
  }, [settingsPages]);

  // Extrair categorias ordenadas
  const categories = useMemo(() => {
    return Object.keys(settingsByCategory).sort();
  }, [settingsByCategory]);

  return {
    settingsPages,
    settingsByCategory,
    categories,
    isLoading
  };
}

