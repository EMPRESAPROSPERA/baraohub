// @ts-nocheck
/**
 * Bootstrap - Sistema de Inicialização
 * 
 * Exporta funções de inicialização da aplicação
 */

export {
  initializeApp,
  isAppInitialized,
  resetInitialization
} from './initializeApp';

export type { AppInitConfig } from './initializeApp';

export {
  autoRegisterModules,
  registerModulesManually,
  initializeModules
} from './registerModules';

export { earlyInitializeModules } from './earlyInit';



