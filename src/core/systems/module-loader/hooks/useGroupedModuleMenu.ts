// @ts-nocheck
/**
 * Hook para agrupar menus por Sistema → Área
 * Usado no DynamicSidebar para renderizar menu hierárquico
 * 
 * IMPORTANTE: Garante que TODOS os itens de menu sejam incluídos,
 * mesmo que não consigam ser mapeados a um sistema/área específico
 */

import { useMemo } from 'react';
import { useModuleMenu } from './useModuleMenu';
import { useModules } from './useModules';
import { MenuItemConfig, ModuleConfig } from '../types';
import { SYSTEMS, SystemType } from '../systemMapping';

export interface GroupedMenuItems {
  system: SystemType;
  systemName: string;
  systemDescription: string;
  areas: {
    area: string;
    areaName: string;
    areaDescription?: string;
    menuItems: MenuItemConfig[];
  }[];
}

/**
 * Hook para obter menus agrupados por Sistema → Área
 * 
 * Garante que TODOS os itens de menu sejam incluídos, mesmo que não tenham
 * sistema/área definidos (serão colocados em "Outros")
 */
export function useGroupedModuleMenu(): GroupedMenuItems[] {
  const { menuItems } = useModuleMenu();
  const modules = useModules();

  return useMemo(() => {
    // Criar mapa de módulo ID -> sistema/área
    const moduleSystemMap = new Map<string, { system: SystemType; area: string }>();
    
    modules.forEach(module => {
      if (module.system && module.area) {
        moduleSystemMap.set(module.id, {
          system: module.system,
          area: module.area
        });
      }
    });

    // Criar mapa reverso: menuItem -> moduleId
    // Estratégia: criar múltiplos mapas para garantir mapeamento correto
    const menuItemToModuleMap = new Map<string, string>(); // Por chave única (id_path_label)
    const menuItemToModuleByPath = new Map<string, string>(); // Por path exato
    const menuItemToModuleById = new Map<string, string>(); // Por ID
    
    // Função helper para criar chave única de um menu item
    const getMenuItemKey = (item: MenuItemConfig): string => {
      return `${item.id}_${item.path || ''}_${item.label}`;
    };
    
    modules.forEach(module => {
      if (module.menu) {
        module.menu.forEach(menuItem => {
          // Mapear por chave única
          const menuKey = getMenuItemKey(menuItem);
          menuItemToModuleMap.set(menuKey, module.id);
          
          // Mapear por path (se existir)
          if (menuItem.path) {
            menuItemToModuleByPath.set(menuItem.path, module.id);
          }
          
          // Mapear por ID
          menuItemToModuleById.set(menuItem.id, module.id);
          
          // Também mapear children se existirem
          if (menuItem.children) {
            menuItem.children.forEach(child => {
              const childKey = getMenuItemKey(child);
              menuItemToModuleMap.set(childKey, module.id);
              
              if (child.path) {
                menuItemToModuleByPath.set(child.path, module.id);
              }
              
              menuItemToModuleById.set(child.id, module.id);
            });
          }
        });
      }
    });

    // Agrupar menus por sistema e área
    const grouped: Map<SystemType, Map<string, MenuItemConfig[]>> = new Map();
    const unmappedItems: MenuItemConfig[] = [];

    // Inicializar estrutura
    for (const systemId of Object.keys(SYSTEMS) as SystemType[]) {
      grouped.set(systemId, new Map());
      const system = SYSTEMS[systemId];
      for (const areaId of Object.keys(system.areas)) {
        grouped.get(systemId)!.set(areaId, []);
      }
    }

    // Agrupar itens de menu
    // IMPORTANTE: Filtrar children duplicados - só processar itens raiz
    // Children já estão incluídos no item pai, não devem ser processados separadamente
    const processedItemIds = new Set<string>();
    const rootMenuItems = menuItems.filter(menuItem => {
      // Verificar se este item é child de outro item
      const isChild = menuItems.some(otherItem => 
        otherItem.children?.some(child => 
          child.id === menuItem.id || 
          (child.path && menuItem.path && child.path === menuItem.path)
        )
      );
      
      // Se já foi processado, pular
      if (processedItemIds.has(menuItem.id)) {
        return false;
      }
      
      // Se é child, não processar separadamente
      if (isChild) {
        return false;
      }
      
      processedItemIds.add(menuItem.id);
      return true;
    });

    console.log('[useGroupedModuleMenu] 🔄 Processando menus:', {
      totalMenuItems: menuItems.length,
      rootMenuItems: rootMenuItems.length,
      totalModules: modules.length,
      menuItemsDetails: rootMenuItems.map(m => ({ id: m.id, label: m.label, path: m.path, hasChildren: !!m.children }))
    });

    rootMenuItems.forEach(menuItem => {
      let moduleId: string | undefined = undefined;
      
      // Tentar múltiplas estratégias de mapeamento (em ordem de confiabilidade)
      // 1. Por chave única (id_path_label) - mais confiável
      const menuKey = getMenuItemKey(menuItem);
      moduleId = menuItemToModuleMap.get(menuKey);
      
      // 2. Por path exato (se não encontrou pela chave)
      if (!moduleId && menuItem.path) {
        moduleId = menuItemToModuleByPath.get(menuItem.path);
      }
      
      // 3. Por ID (se ainda não encontrou)
      if (!moduleId) {
        moduleId = menuItemToModuleById.get(menuItem.id);
      }
      
      // 4. Tentar encontrar por correspondência parcial de path
      if (!moduleId && menuItem.path) {
        for (const [path, modId] of menuItemToModuleByPath.entries()) {
          if (menuItem.path.startsWith(path) || path.startsWith(menuItem.path)) {
            moduleId = modId;
            break;
          }
        }
      }
      
      // 5. Tentar encontrar módulo pelo ID do menu item correspondendo ao ID do módulo
      if (!moduleId) {
        const matchingModule = modules.find(m => 
          m.id === menuItem.id || 
          menuItem.id?.startsWith(m.id) ||
          menuItem.path?.includes(m.id)
        );
        if (matchingModule) {
          moduleId = matchingModule.id;
        }
      }
      
      if (moduleId) {
        const moduleInfo = moduleSystemMap.get(moduleId);
        if (moduleInfo) {
          const areaMap = grouped.get(moduleInfo.system);
          if (areaMap) {
            const areaMenus = areaMap.get(moduleInfo.area) || [];
            areaMenus.push(menuItem);
            areaMap.set(moduleInfo.area, areaMenus);
          } else {
            // Sistema não encontrado, adicionar aos não mapeados
            unmappedItems.push(menuItem);
          }
        } else {
          // Módulo não tem system/area definido, adicionar aos não mapeados
          unmappedItems.push(menuItem);
        }
      } else {
        // Não conseguiu mapear, adicionar aos não mapeados
        console.warn('[useGroupedModuleMenu] ⚠️ Item de menu não mapeado:', {
          id: menuItem.id,
          label: menuItem.label,
          path: menuItem.path,
          key: menuKey
        });
        unmappedItems.push(menuItem);
      }
    });

    // Converter para array formatado
    const result: GroupedMenuItems[] = [];
    for (const [systemId, areasMap] of grouped.entries()) {
      const system = SYSTEMS[systemId];
      if (!system) continue;

      const areas: GroupedMenuItems['areas'] = [];
      for (const [areaId, areaMenus] of areasMap.entries()) {
        if (areaMenus.length === 0) continue; // Pular áreas sem menus

        const areaConfig = system.areas[areaId];
        if (!areaConfig) continue;

        areas.push({
          area: areaId,
          areaName: areaConfig.name,
          areaDescription: areaConfig.description,
          menuItems: areaMenus.sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
        });
      }

      if (areas.length > 0) {
        result.push({
          system: systemId,
          systemName: system.name,
          systemDescription: system.description,
          areas
        });
      }
    }

    // Adicionar itens não mapeados em uma seção "Outros" se houver
    if (unmappedItems.length > 0) {
      console.log('[useGroupedModuleMenu] 📦 Itens não mapeados:', unmappedItems.length);
      
      // Tentar adicionar ao sistema "sistema" se existir
      const sistemaSystem = SYSTEMS['sistema'];
      if (sistemaSystem) {
        const sistemaAreas = result.find(r => r.system === 'sistema');
        if (sistemaAreas) {
          // Adicionar área "Outros" se não existir
          let outrosArea = sistemaAreas.areas.find(a => a.area === 'outros');
          if (!outrosArea) {
            outrosArea = {
              area: 'outros',
              areaName: 'Outros',
              areaDescription: 'Módulos e funcionalidades adicionais',
              menuItems: []
            };
            sistemaAreas.areas.push(outrosArea);
          }
          outrosArea.menuItems.push(...unmappedItems.sort((a, b) => (a.order ?? 999) - (b.order ?? 999)));
        } else {
          // Criar novo sistema "sistema" com área "Outros"
          result.push({
            system: 'sistema',
            systemName: sistemaSystem.name,
            systemDescription: sistemaSystem.description,
            areas: [{
              area: 'outros',
              areaName: 'Outros',
              areaDescription: 'Módulos e funcionalidades adicionais',
              menuItems: unmappedItems.sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
            }]
          });
        }
      } else {
        // Se não existe sistema "sistema", criar um grupo genérico
        result.push({
          system: 'sistema' as SystemType,
          systemName: 'Sistema',
          systemDescription: 'Funcionalidades do sistema',
          areas: [{
            area: 'outros',
            areaName: 'Outros',
            areaDescription: 'Módulos e funcionalidades adicionais',
            menuItems: unmappedItems.sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
          }]
        });
      }
    }

    // Ordenar sistemas pela ordem de registro dos módulos
    // Mantém a ordem definida em moduleRegistry.ts
    result.sort((a, b) => {
      // Pegar o menor order de cada sistema (baseado nos módulos registrados)
      const aMinOrder = Math.min(...modules
        .filter(m => m.system === a.system)
        .map(m => m.order ?? 999));
      const bMinOrder = Math.min(...modules
        .filter(m => m.system === b.system)
        .map(m => m.order ?? 999));
      
      return aMinOrder - bMinOrder;
    });

    console.log('[useGroupedModuleMenu] ✅ Resultado final:', {
      sistemas: result.length,
      totalAreas: result.reduce((sum, s) => sum + s.areas.length, 0),
      totalItens: result.reduce((sum, s) => sum + s.areas.reduce((sumA, a) => sumA + a.menuItems.length, 0), 0),
      itensNaoMapeados: unmappedItems.length
    });

    return result;
  }, [menuItems, modules]);
}
