// @ts-nocheck
/**
 * Hook para agrupar módulos por Sistema → Área
 * 
 * Retorna módulos organizados hierarquicamente para uso no Dashboard
 */

import { useMemo } from 'react';
import { ModuleConfig } from '../types';
import { SYSTEMS, SystemType } from '../systemMapping';
import { useModules } from './useModules';

export interface GroupedModules {
  system: SystemType;
  systemName: string;
  systemDescription: string;
  areas: {
    area: string;
    areaName: string;
    areaDescription?: string;
    modules: ModuleConfig[];
  }[];
}

/**
 * Hook para obter módulos agrupados por Sistema → Área
 */
export function useGroupedModules(): GroupedModules[] {
  const modules = useModules();

  return useMemo(() => {
    // Agrupar módulos por sistema e área
    const grouped: Map<SystemType, Map<string, ModuleConfig[]>> = new Map();

    // Inicializar estrutura
    for (const systemId of Object.keys(SYSTEMS) as SystemType[]) {
      grouped.set(systemId, new Map());
      const system = SYSTEMS[systemId];
      for (const areaId of Object.keys(system.areas)) {
        grouped.get(systemId)!.set(areaId, []);
      }
    }

    // Agrupar módulos
    for (const module of modules) {
      if (module.system && module.area) {
        const areaMap = grouped.get(module.system);
        if (areaMap) {
          const areaModules = areaMap.get(module.area) || [];
          areaModules.push(module);
          areaMap.set(module.area, areaModules);
        }
      }
    }

    // Converter para array formatado
    const result: GroupedModules[] = [];
    for (const [systemId, areasMap] of grouped.entries()) {
      const system = SYSTEMS[systemId];
      if (!system) continue;

      const areas: GroupedModules['areas'] = [];
      for (const [areaId, areaModules] of areasMap.entries()) {
        if (areaModules.length === 0) continue; // Pular áreas sem módulos

        const areaConfig = system.areas[areaId];
        if (!areaConfig) continue;

        areas.push({
          area: areaId,
          areaName: areaConfig.name,
          areaDescription: areaConfig.description,
          modules: areaModules.sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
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

    // Ordenar sistemas por ordem lógica
    const systemOrder: SystemType[] = ['sistema', 'crm', 'erp', 'hr', 'marketing', 'gestao', 'precificacao', 'parcerias'];
    result.sort((a, b) => {
      const aIndex = systemOrder.indexOf(a.system);
      const bIndex = systemOrder.indexOf(b.system);
      if (aIndex === -1 && bIndex === -1) return 0;
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });

    return result;
  }, [modules]);
}





