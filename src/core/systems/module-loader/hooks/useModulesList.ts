// @ts-nocheck
/**
 * Hook para listar todos os módulos registrados
 */

import { useMemo } from 'react';
import { getMenuItems, getModules, getSettingsPages } from '../moduleLoader';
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
      // Contar menus: incluir menu raiz + children
      let menuItemsCount = 0;
      if (config.menu && config.menu.length > 0) {
        config.menu.forEach(menuItem => {
          menuItemsCount++; // Conta o item raiz
          if (menuItem.children && menuItem.children.length > 0) {
            menuItemsCount += menuItem.children.length; // Conta os children
          }
        });
      }
      
      // Contar settings: usar o array de settings do próprio módulo
      const settingsCount = config.settings ? config.settings.length : 0;

      // Extrair features do módulo - usar labels dos children para ter mais detalhes
      const features: string[] = [];
      
      if (config.menu && config.menu.length > 0) {
        config.menu.forEach(menuItem => {
          if (menuItem.children && menuItem.children.length > 0) {
            menuItem.children.forEach(child => {
              if (child.label) features.push(child.label);
            });
          } else if (menuItem.label) {
            features.push(menuItem.label);
          }
        });
      }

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



