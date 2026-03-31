// @ts-nocheck
/**
 * Inicialização Antecipada de Módulos
 * 
 * Registra módulos de forma síncrona ANTES do React renderizar.
 * Isso garante que os módulos estarão disponíveis no primeiro render.
 * 
 * NOTA: Esta função NÃO é executada automaticamente mais.
 * Use initializeApp() do initializeApp.ts que gerencia o registro de forma centralizada.
 */

import { initializeModuleSystem, registerModule } from '../module-loader';

/**
 * Flag para evitar execução múltipla
 */
let hasEarlyInitialized = false;

/**
 * Inicializa e registra módulos de forma síncrona
 * Deve ser chamado ANTES do React renderizar (no nível do módulo)
 * 
 * @deprecated Use initializeApp() do initializeApp.ts em vez disso
 */
export function earlyInitializeModules(): void {
  // Evitar execução múltipla
  if (hasEarlyInitialized) {
    console.log('[EarlyInit] ⚠️ Já foi inicializado anteriormente. Ignorando...');
    return;
  }

  console.log('[EarlyInit] 🚀 Inicializando módulos de forma síncrona...');
  hasEarlyInitialized = true;
  
  // Inicializar sistema
  initializeModuleSystem();
  
  try {
    // Vite's import.meta.glob com eager: true para carregar síncronamente
    // Usa ** para busca recursiva em qualquer nível de profundidade
    const moduleConfigs = import.meta.glob<{ default: unknown }>(
      '/src/modules/**/config/module.config.ts',  // Busca recursiva em todos os níveis (Sistema → Área → Módulo)
      { eager: true } // IMPORTANTE: eager = síncrono
    );

    const moduleCount = Object.keys(moduleConfigs).length;
    console.log(`[EarlyInit] 📦 Encontrados ${moduleCount} módulos`);

    // Registrar cada módulo
    for (const [path, module] of Object.entries(moduleConfigs)) {
      try {
        const config = module.default;
        
        if (!config || !config.id) {
          console.warn(`[EarlyInit] ⚠️ Módulo em ${path} não tem configuração válida`);
          continue;
        }

        console.log(`[EarlyInit] ✅ Registrando módulo: ${config.name} (${config.id})`);
        registerModule(config);
      } catch (error) {
        console.error(`[EarlyInit] ❌ Erro ao registrar módulo em ${path}:`, error);
      }
    }

    console.log('[EarlyInit] 🎉 Todos os módulos registrados!');
  } catch (error) {
    console.error('[EarlyInit] ❌ Erro no registro de módulos:', error);
  }
}

// ❌ REMOVIDO: Não executar automaticamente mais
// A inicialização deve ser feita via initializeApp() para evitar duplicação

