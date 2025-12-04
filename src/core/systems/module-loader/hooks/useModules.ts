/**
 * Hook para acessar módulos registrados
 */

import { useState, useEffect } from 'react';
import { getModules } from '../moduleLoader';
import type { ModuleConfig } from '../types';

/**
 * Hook que retorna todos os módulos registrados no sistema
 * Os módulos são filtrados dinamicamente baseado no BusinessType ativo
 * @returns Array de configurações de módulos
 */
export function useModules(): ModuleConfig[] {
  const [modules, setModules] = useState<ModuleConfig[]>(() => {
    const initialModules = getModules();
    console.log('[useModules] 📦 Módulos iniciais:', initialModules.length);
    return initialModules;
  });

  useEffect(() => {
    const handleBusinessTypeChange = () => {
      console.log('[useModules] 🔄 Business type changed, reloading modules...');
      const updatedModules = getModules();
      console.log('[useModules] 📦 Módulos atualizados:', updatedModules.length);
      setModules(updatedModules);
    };

    // Listen for business type changes
    window.addEventListener('businessTypeChanged', handleBusinessTypeChange);

    return () => {
      window.removeEventListener('businessTypeChanged', handleBusinessTypeChange);
    };
  }, []);

  return modules;
}
