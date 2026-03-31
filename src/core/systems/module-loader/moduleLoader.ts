// @ts-nocheck
/**
 * Module Loader - Sistema de Descoberta Automática de Módulos
 * 
 * Este sistema permite que módulos registrem seus menus e configurações
 * de forma automática, eliminando a necessidade de hardcoding.
 */

import { 
  LoadedModules, 
  MenuItemConfig, 
  ModuleConfig,
  ModuleLoaderOptions,
  SettingsPageConfig 
} from './types';
import { featureFlagService } from '@/core/feature-flags/FeatureFlagService';

/**
 * Registro central de módulos
 */
class ModuleRegistry {
  private modules: Map<string, ModuleConfig> = new Map();
  private initialized = false;

  /**
   * Registra um módulo
   */
  register(config: ModuleConfig): void {
    if (this.modules.has(config.id)) {
      // Em desenvolvimento, apenas avisar sem sobrescrever para evitar logs excessivos
      if (import.meta.env.DEV) {
        console.warn(`[ModuleLoader] ⚠️ Módulo ${config.id} já está registrado. Ignorando registro duplicado.`);
      }
      return; // Não sobrescrever módulos já registrados
    }
    
    if (import.meta.env.DEV) {
      // console.debug(`[ModuleLoader] ✅ Registrando módulo: ${config.name} (${config.id})`);
    }
    this.modules.set(config.id, config);
  }

  /**
   * Remove um módulo do registro
   */
  unregister(moduleId: string): void {
    this.modules.delete(moduleId);
  }

  /**
   * Obtém um módulo específico
   */
  getModule(moduleId: string): ModuleConfig | undefined {
    return this.modules.get(moduleId);
  }

  /**
   * Obtém todos os módulos registrados
   */
  getAllModules(): ModuleConfig[] {
    return Array.from(this.modules.values());
  }

  /**
   * Verifica se um módulo está registrado
   */
  hasModule(moduleId: string): boolean {
    return this.modules.has(moduleId);
  }

  /**
   * Limpa todos os módulos (útil para testes)
   */
  clear(): void {
    this.modules.clear();
    this.initialized = false;
  }

  /**
   * Marca como inicializado
   */
  setInitialized(value: boolean): void {
    this.initialized = value;
  }

  /**
   * Verifica se já foi inicializado
   */
  isInitialized(): boolean {
    return this.initialized;
  }
}

// Instância singleton do registro
const registry = new ModuleRegistry();

/**
 * Registra um módulo no sistema
 */
export function registerModule(config: ModuleConfig): void {
  registry.register(config);
}

/**
 * Remove um módulo do sistema
 */
export function unregisterModule(moduleId: string): void {
  registry.unregister(moduleId);
}

/**
 * Obtém um módulo específico
 */
export function getModule(moduleId: string): ModuleConfig | undefined {
  return registry.getModule(moduleId);
}

/**
 * Carrega todos os módulos registrados
 */
export function loadModules(options: ModuleLoaderOptions = {}): LoadedModules {
  const {
    includeDisabled = false,
    filterByPermissions = false,
    permissions = null
  } = options;

  let modules = registry.getAllModules();

  // Filtrar módulos desabilitados
  if (!includeDisabled) {
    modules = modules.filter(m => m.enabled !== false);
  }

  // Filtrar por feature flags
  modules = modules.filter(m => {
    // Se o módulo não tem feature flag, sempre incluir
    if (!m.featureFlag) return true;
    
    // Verificar se a feature flag está habilitada
    const isEnabled = featureFlagService.isFeatureEnabled(m.featureFlag);
    
    if (!isEnabled) {
      console.log(`[ModuleLoader] 🚫 Módulo ${m.name} filtrado por feature flag: ${m.featureFlag}`);
    }
    
    return isEnabled;
  });

  // Filtrar por permissões se necessário
  if (filterByPermissions && permissions) {
    modules = modules.filter(m => {
      if (!m.permissions || m.permissions.length === 0) return true;
      return m.permissions.some(p => permissions[p] === true);
    });
  }

  // Ordenar por ordem definida
  modules.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

  // Construir itens de menu
  const menuItems = buildMenuItems(modules, permissions);

  // Construir páginas de configuração
  const settingsPages = buildSettingsPages(modules, permissions);

  return {
    modules: new Map(modules.map(m => [m.id, m])),
    menuItems,
    settingsPages
  };
}

/**
 * Constrói itens de menu a partir dos módulos
 */
function buildMenuItems(
  modules: ModuleConfig[], 
  permissions: unknown
): MenuItemConfig[] {
  console.log('[buildMenuItems] 🔨 Construindo itens de menu:', {
    modulesCount: modules.length,
    hasPermissions: !!permissions
  });
  
  const allMenuItems: MenuItemConfig[] = [];

  for (const module of modules) {
    console.log(`[buildMenuItems] 📦 Processando módulo: ${module.name}`, {
      hasMenu: !!module.menu,
      menuCount: module.menu?.length || 0
    });
    
    if (!module.menu) continue;

    for (const menuItem of module.menu) {
      const visible = shouldShow(menuItem.show, permissions);
      console.log(`[buildMenuItems] 🔍 Item: ${menuItem.label}`, {
        visible,
        hasShowFunction: typeof menuItem.show === 'function'
      });
      
      // Verificar visibilidade
      if (!visible) continue;

      allMenuItems.push({
        ...menuItem,
        order: menuItem.order ?? 999
      });
    }
  }

  // Ordenar por ordem
  allMenuItems.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

  console.log('[buildMenuItems] ✅ Total de itens:', allMenuItems.length);
  
  return allMenuItems;
}

/**
 * Constrói páginas de configuração a partir dos módulos
 */
function buildSettingsPages(
  modules: ModuleConfig[],
  permissions: unknown
): SettingsPageConfig[] {
  const allSettingsPages: SettingsPageConfig[] = [];

  for (const module of modules) {
    if (!module.settings) continue;

    for (const settingsPage of module.settings) {
      // Verificar visibilidade
      if (!shouldShow(settingsPage.show, permissions)) continue;

      allSettingsPages.push({
        ...settingsPage,
        order: settingsPage.order ?? 999
      });
    }
  }

  // Ordenar por ordem
  allSettingsPages.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

  return allSettingsPages;
}

/**
 * Verifica se um item deve ser mostrado baseado em permissões
 */
function shouldShow(
  show: boolean | ((permissions: unknown) => boolean) | undefined,
  permissions: unknown
): boolean {
  if (show === undefined) return true;
  if (typeof show === 'boolean') return show;
  if (typeof show === 'function') return show(permissions);
  return true;
}

/**
 * Obtém todos os módulos registrados
 */
export function getModules(): ModuleConfig[] {
  return registry.getAllModules();
}

export function getMenuItems(permissions?: unknown): MenuItemConfig[] {
  console.log('[getMenuItems] 🔍 Carregando itens de menu:', {
    hasPermissions: !!permissions,
    permissions: permissions ? {
      role: permissions.role,
      access_level: permissions.access_level
    } : null
  });
  
  const { menuItems } = loadModules({ 
    filterByPermissions: !!permissions,
    permissions 
  });
  
  console.log('[getMenuItems] 📋 Itens carregados:', menuItems.length, menuItems);
  
  return menuItems;
}

/**
 * Obtém todas as páginas de configuração
 */
export function getSettingsPages(permissions?: unknown): SettingsPageConfig[] {
  const { settingsPages } = loadModules({
    filterByPermissions: !!permissions,
    permissions
  });
  return settingsPages;
}

/**
 * Inicializa o sistema de módulos
 * Deve ser chamado uma vez no início da aplicação
 */
export function initializeModuleSystem(): void {
  if (registry.isInitialized()) {
    console.log('[ModuleLoader] Sistema já inicializado');
    return;
  }

  console.log('[ModuleLoader] Inicializando sistema de módulos...');
  
  // Aqui podemos adicionar lógica de inicialização adicional
  // Por exemplo, carregar módulos de forma assíncrona
  
  registry.setInitialized(true);
  console.log('[ModuleLoader] Sistema de módulos inicializado com sucesso');
}

/**
 * Limpa o registro (útil para testes)
 */
export function clearModuleRegistry(): void {
  registry.clear();
}

/**
 * Exporta o registry para uso em hooks
 */
export { registry };



