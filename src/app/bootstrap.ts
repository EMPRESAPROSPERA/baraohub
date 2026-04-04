import { queryClient } from './queryClient';
import { initializeApp } from '@/core/systems/bootstrap';

/**
 * Inicialização do aplicativo Barão Hub
 * Responsabilidades:
 * - Carregar configurações de bootstrap do core
 * - Configurar listeners globais (company changes)
 * - Preparar estado inicial
 */

export async function initializeBaraoHub(): Promise<void> {
  // Importar initializeApp do core
  const { initializeApp } = await import('@/core/systems/bootstrap');

  // 🚀 Inicializar Sistema Core
  await initializeApp({
    debug: import.meta.env.DEV,
    autoDiscovery: true,
    onInitialized: () => {
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('✅ Barão Hub inicializado com Sistema Core');
      }
    }
  });
}

/**
 * Setup de listeners globais
 * - Invalida cache quando empresa muda
 */
export function setupGlobalListeners(): () => void {
  const handleCompanyChange = (event: CustomEvent) => {
    console.log('[App] 🔄 Empresa mudou, invalidando cache do React Query...');
    // Invalidar TODO o cache para forçar recarregamento com nova empresa
    queryClient.invalidateQueries();
  };

  window.addEventListener('companyChanged', handleCompanyChange as EventListener);

  // Retornar função para cleanup
  return () => {
    window.removeEventListener('companyChanged', handleCompanyChange as EventListener);
  };
}
