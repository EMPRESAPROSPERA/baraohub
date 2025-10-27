/**
 * Module Loader - Sistema de Descoberta Automática de Módulos
 * 
 * Exporta todas as funcionalidades do sistema de módulos
 */

// Core
export {
  registerModule,
  unregisterModule,
  getModule,
  loadModules,
  getMenuItems,
  getSettingsPages,
  initializeModuleSystem,
  clearModuleRegistry,
  registry
} from './moduleLoader';

// Types
export type {
  ModuleConfig,
  MenuItemConfig,
  MenuSectionConfig,
  SettingsPageConfig,
  LoadedModules,
  ModuleLoaderOptions,
  ModuleInfo,
  ModuleColorScheme,
  SettingSourceInfo,
  SettingsByCategory,
  RouteConfig
} from './types';

// Hooks
export { useModuleMenu } from './hooks/useModuleMenu';
export type { UseModuleMenuResult } from './hooks/useModuleMenu';

export { useModuleSettings } from './hooks/useModuleSettings';
export type { UseModuleSettingsResult } from './hooks/useModuleSettings';



