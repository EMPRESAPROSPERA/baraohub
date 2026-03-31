// @ts-nocheck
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
  RouteConfig,
  SystemType
} from './types';

// Hooks
export { useModuleMenu } from './hooks/useModuleMenu';
export type { UseModuleMenuResult } from './hooks/useModuleMenu';

export { useModuleSettings } from './hooks/useModuleSettings';
export type { UseModuleSettingsResult } from './hooks/useModuleSettings';

export { useModules } from './hooks/useModules';
export { useGroupedModules } from './hooks/useGroupedModules';
export type { GroupedModules } from './hooks/useGroupedModules';

export { useGroupedModuleMenu } from './hooks/useGroupedModuleMenu';
export type { GroupedMenuItems } from './hooks/useGroupedModuleMenu';



