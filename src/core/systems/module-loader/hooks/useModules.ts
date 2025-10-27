/**
 * Hook para acessar módulos registrados
 */

import { useMemo } from 'react';
import { getModules } from '../moduleLoader';
import type { ModuleConfig } from '../types';

/**
 * Hook que retorna todos os módulos registrados no sistema
 * Os módulos são registrados síncronamente no earlyInit antes do React renderizar
 * @returns Array de configurações de módulos
 */
export function useModules(): ModuleConfig[] {
  return useMemo(() => {
    const modules = getModules();
    console.log('[useModules] 📦 Módulos disponíveis:', modules.length);
    return modules;
  }, []); // Módulos são estáticos após earlyInit
}

