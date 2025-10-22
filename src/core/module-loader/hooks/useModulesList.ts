/**
 * Hook para listar todos os módulos registrados
 */

import { useMemo } from 'react';
import { getModules, getMenuItems, getSettingsPages } from '../moduleLoader';
import { ModuleInfo } from '../types';

export interface UseModulesListResult {
  modules: ModuleInfo[];
  isLoading: boolean;
}

/**
 * Hook que retorna informações sobre todos os módulos registrados
 */
export function useModulesList(): UseModulesListResult {
  const modules = useMemo(() => {
    const modulesList = getModules();
    const menuItems = getMenuItems();
    const settingsPages = getSettingsPages();

    // Criar um Map para lookup rápido
    const moduleMap = new Map(modulesList.map(mod => [mod.id, mod]));

    const modulesInfo: ModuleInfo[] = [];

    modulesList.forEach((config) => {
      // Contar quantos menus e settings este módulo tem
      const menuItemsCount = menuItems.filter(
        item => item.id?.startsWith(config.id)
      ).length;
      
      const settingsCount = settingsPages.filter(
        setting => setting.id?.startsWith(config.id) || setting.category === config.name
      ).length;

      // Extrair features do módulo
      const features: string[] = [];
      if (menuItemsCount > 0) features.push(`${menuItemsCount} menu${menuItemsCount > 1 ? 's' : ''}`);
      if (settingsCount > 0) features.push(`${settingsCount} configuração${settingsCount > 1 ? 'ões' : ''}`);
      if (config.menu && config.menu.length > 0) features.push('Navegação');
      if (config.settings && config.settings.length > 0) features.push('Configurações');

      modulesInfo.push({
        id: config.id,
        name: config.name,
        description: config.description || 'Sem descrição',
        version: config.version,
        status: config.enabled !== false ? 'active' : 'inactive',
        features,
        settingsCount,
        menuItemsCount,
        dependencies: config.permissions || [],
        author: 'Sistema',
      });
    });

    // Ordenar por order
    return modulesInfo.sort((a, b) => {
      const configA = moduleMap.get(a.id);
      const configB = moduleMap.get(b.id);
      return (configA?.order || 0) - (configB?.order || 0);
    });
  }, []);

  return {
    modules,
    isLoading: false
  };
}



