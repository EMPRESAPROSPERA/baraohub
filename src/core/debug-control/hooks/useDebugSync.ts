import { useEffect } from 'react';
import { useLogControl } from './useLogControl';
import { debug, syncLogControl } from '../utils/debug';

/**
 * Hook para sincronizar o sistema de debug com o controle de logs
 * Deve ser usado uma vez no componente raiz da aplicação
 */
export const useDebugSync = () => {
  const { logState } = useLogControl();

  useEffect(() => {
    // Sincronizar estado com o sistema de debug
    syncLogControl(logState);
  }, [logState]);

  return { logState };
};
