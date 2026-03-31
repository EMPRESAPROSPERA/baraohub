// @ts-nocheck
/**
 * Hook para acessar módulos registrados
 */

import { useEffect, useState } from 'react';
import { getModules } from '../moduleLoader';
import type { ModuleConfig } from '../types';

/**
 * Hook que retorna todos os módulos registrados no sistema
 * Os módulos são filtrados dinamicamente baseado no BusinessType ativo
 * @returns Array de configurações de módulos
 */
export function useModules(): ModuleConfig[] {
  console.log('[BOOT 24] useModules hook start');

  const [modules, setModules] = useState<ModuleConfig[]>(() => {
    const initialModules = getModules();
    console.log('[BOOT 25] useModules initial state', {
      modulesCount: initialModules.length,
    });
    // console.log('[useModules] 📦 Módulos iniciais:', initialModules.length);
    return initialModules;
  });

  useEffect(() => {
    const reloadModules = () => {
      // console.log('[useModules] 🔄 Modules changed, reloading...');
      const updatedModules = getModules();
      // console.log('[useModules] 📦 Módulos atualizados:', updatedModules.length);
      setModules(updatedModules);
    };

    // Listen for business type changes
    window.addEventListener('businessTypeChanged', reloadModules);
    
    // Listen for module registration events
    window.addEventListener('modulesRegistered', reloadModules);
    window.addEventListener('modulesInitialized', reloadModules);

    return () => {
      window.removeEventListener('businessTypeChanged', reloadModules);
      window.removeEventListener('modulesRegistered', reloadModules);
      window.removeEventListener('modulesInitialized', reloadModules);
    };
  }, []);

  return modules;
}
