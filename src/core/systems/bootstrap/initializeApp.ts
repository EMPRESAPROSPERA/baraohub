/**
 * Inicialização da Aplicação
 * 
 * Ponto central de inicialização para qualquer projeto usando este sistema.
 * Basta chamar initializeApp() no App.tsx e tudo funciona automaticamente.
 */

import { initializeModules, registerModulesManually } from './registerModules';
import { AutomationIntegrationService } from '../../modules/automation/services/automationIntegrationService';

/**
 * Configurações de inicialização da aplicação
 */
export interface AppInitConfig {
  /** Habilitar logs de debug */
  debug?: boolean;
  /** Habilitar auto-discovery de módulos */
  autoDiscovery?: boolean;
  /** Módulos a serem registrados manualmente */
  manualModules?: unknown[];
  /** Callback após inicialização */
  onInitialized?: () => void;
}

/**
 * Estado da aplicação
 */
let isInitialized = false;
let initializationPromise: Promise<void> | null = null;

/**
 * Inicializa a aplicação completa
 * 
 * +
 * Esta é a função principal que deve ser chamada no App.tsx.
 * Ela inicializa todo o sistema de módulos, descoberta automática, etc.
 * 
 * @example
 * ```tsx
 * // App.tsx
 * import { initializeApp } from '@/core/systems/bootstrap';
 * 
 * function App() {
 *   useEffect(() => {
 *     initializeApp();
 *   }, []);
 *   
 *   return <ModularLayout />;
 * }
 * ```
 */
export async function initializeApp(config: AppInitConfig = {}): Promise<void> {
  // Evitar inicialização múltipla
  if (isInitialized) {
    console.log('[App] ✅ Aplicação já está inicializada');
    return;
  }

  // Se já está inicializando, retornar a promise existente
  if (initializationPromise) {
    console.log('[App] ⏳ Aguardando inicialização em progresso...');
    return initializationPromise;
  }

  const {
    debug = false,
    autoDiscovery = true,
    manualModules = [],
    onInitialized
  } = config;

  console.log('[App] 🚀 Inicializando aplicação...');
  if (debug) {
    console.log('[App] 🐛 Modo debug ativado');
  }

  initializationPromise = (async () => {
    try {
      // 0. Registrar serviços core compartilhados
      const automationIntegrationService = AutomationIntegrationService.getInstance();
      await automationIntegrationService.bootstrap();

      // 1. Inicializar sistema de módulos
      if (autoDiscovery) {
        console.log('[App] 🔍 Auto-discovery habilitado');
        await initializeModules();
      }

      // 2. Registrar módulos manuais se houver
      if (manualModules.length > 0) {
        console.log(`[App] 📝 Registrando ${manualModules.length} módulos manuais`);
        registerModulesManually(manualModules);
      }

      // 3. Callback pós-inicialização
      if (onInitialized) {
        console.log('[App] 🎯 Executando callback de inicialização');
        onInitialized();
      }

      isInitialized = true;
      console.log('[App] ✅ Aplicação inicializada com sucesso!');
    } catch (error) {
      console.error('[App] ❌ Erro na inicialização:', error);
      throw error;
    } finally {
      initializationPromise = null;
    }
  })();

  return initializationPromise;
}

/**
 * Verifica se a aplicação está inicializada
 */
export function isAppInitialized(): boolean {
  return isInitialized;
}

/**
 * Reseta o estado de inicialização (útil para testes)
 */
export function resetInitialization(): void {
  isInitialized = false;
  initializationPromise = null;
  console.log('[App] 🔄 Estado de inicialização resetado');
}



