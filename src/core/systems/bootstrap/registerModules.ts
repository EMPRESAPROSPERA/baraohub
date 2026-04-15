// @ts-nocheck
/**
 * Sistema de Auto-Discovery de Módulos
 * 
 * Este arquivo permite que módulos sejam descobertos e registrados automaticamente,
 * sem necessidade de importação manual.
 */

import { initializeModuleSystem, registerModule } from '../module-loader';

/**
 * Registra módulos automaticamente usando Vite's import.meta.glob
 * 
 * Busca todos os arquivos module.config.ts dentro de src/modules/
 * e registra automaticamente no sistema.
 */
/**
 * Flag para evitar registro múltiplo
 */
let hasAutoRegistered = false;

export async function autoRegisterModules(): Promise<void> {
  // Evitar registro múltiplo
  if (hasAutoRegistered) {
    console.log('[Bootstrap] ⚠️ Módulos já foram registrados automaticamente. Ignorando...');
    return;
  }

  console.log('[Bootstrap] 🔍 Buscando módulos...');
  hasAutoRegistered = true;
  
  try {
    // Vite's import.meta.glob para descobrir módulos automaticamente
    // Busca em módulos de negócio e módulos core
    // Usa ** para busca recursiva em qualquer nível de profundidade
    const moduleImporters = import.meta.glob<{ default: unknown }>(
      [
        '/src/modules/**/config/module.config.ts',          // Busca recursiva em todos os níveis (Sistema → Área → Módulo)
        '/src/core/modules/*/config/module.config.ts',     // Módulos core (documentação, debug-control, etc)
      ],
      { eager: false }
    );

    // Carregar todos os módulos em paralelo (lazy)
    const entries = Object.entries(moduleImporters);
    const loaded = await Promise.all(
      entries.map(async ([path, importer]) => {
        try {
          const mod = await importer();
          return [path, mod] as const;
        } catch (err) {
          console.error(`[Bootstrap] ❌ Erro ao carregar ${path}:`, err);
          return null;
        }
      })
    );
    const moduleConfigs: Record<string, { default: unknown }> = {};
    for (const entry of loaded) {
      if (entry) moduleConfigs[entry[0]] = entry[1] as { default: unknown };
    }

    const moduleCount = Object.keys(moduleConfigs).length;
    console.log(`[Bootstrap] 📦 Encontrados ${moduleCount} módulos`);

    // Módulos explicitamente ocultos (features futuras, não deletar arquivos)
    const HIDDEN_MODULE_IDS = ['precificacao', 'precificacao-moveis', 'precificacao-madeiras'];

    // Registrar cada módulo encontrado
    for (const [path, module] of Object.entries(moduleConfigs)) {
      try {
        const config = module.default;
        
        if (!config || !config.id) {
          console.warn(`[Bootstrap] ⚠️ Módulo em ${path} não tem configuração válida`);
          continue;
        }

        if (HIDDEN_MODULE_IDS.includes(config.id)) {
          console.log(`[Bootstrap] 🚫 Módulo oculto ignorado: ${config.name} (${config.id})`);
          continue;
        }

        if (import.meta.env.DEV) {
          console.log(`[Bootstrap] ✅ Registrando módulo: ${config.name} (${config.id})`);
        }
        registerModule(config);
      } catch (error) {
        console.error(`[Bootstrap] ❌ Erro ao registrar módulo em ${path}:`, error);
      }
    }

    console.log('[Bootstrap] 🎉 Todos os módulos registrados!');
    
    // 📢 Notificar sistema que os módulos estão prontos
    window.dispatchEvent(new CustomEvent('modulesRegistered'));
  } catch (error) {
    console.error('[Bootstrap] ❌ Erro no auto-discovery:', error);
    hasAutoRegistered = false; // Resetar flag em caso de erro para permitir retry
  }
}

/**
 * Registra módulos manualmente (fallback ou para casos específicos)
 */
export function registerModulesManually(configs: unknown[]): void {
  console.log(`[Bootstrap] 📝 Registrando ${configs.length} módulos manualmente...`);
  
  configs.forEach(config => {
    try {
      if (!config || !config.id) {
        console.warn('[Bootstrap] ⚠️ Configuração de módulo inválida');
        return;
      }

      console.log(`[Bootstrap] ✅ Registrando: ${config.name}`);
      registerModule(config);
    } catch (error) {
      console.error(`[Bootstrap] ❌ Erro ao registrar ${config?.id}:`, error);
    }
  });
}

/**
 * Inicializa o sistema de módulos completo
 * Deve ser chamado uma vez no início da aplicação
 */
export async function initializeModules(): Promise<void> {
  console.log('[Bootstrap] 🚀 Iniciando sistema de módulos...');
  
  // Inicializar sistema
  initializeModuleSystem();
  
  // Auto-descobrir e registrar módulos
  await autoRegisterModules();
  
  console.log('[Bootstrap] ✅ Sistema de módulos pronto!');
  
  // 📢 Notificar sistema que a inicialização completa terminou
  window.dispatchEvent(new CustomEvent('modulesInitialized'));
}



