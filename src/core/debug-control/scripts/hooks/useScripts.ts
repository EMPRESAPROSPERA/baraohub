/**
 * Hook para gerenciar scripts
 */

import { useQuery } from '@tanstack/react-query';
import { ScriptService } from '../services/scriptService';
import type { Script } from '../types';

export const useScripts = () => {
  return useQuery({
    queryKey: ['debug-scripts'],
    queryFn: async (): Promise<Script[]> => {
      console.log('🔧 [useScripts] Carregando scripts...');
      const scripts = await ScriptService.loadAllScripts();
      console.log(`✅ [useScripts] ${scripts.length} scripts carregados`);
      return scripts;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000,    // 10 minutos
  });
};



























