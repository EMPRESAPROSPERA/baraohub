/**
 * Tipos para o Sistema de Módulos
 * Define as interfaces para configuração de módulos, menus e settings
 */

import { ReactNode, ComponentType, LazyExoticComponent } from 'react';
import { LucideIcon } from 'lucide-react';

/**
 * Configuração de um item de menu
 */
export interface MenuItemConfig {
  id: string;
  label: string;
  path?: string;
  icon?: LucideIcon;
  badge?: string;
  description?: string;
  children?: MenuItemConfig[];
  show?: boolean | ((permissions: any) => boolean);
  order?: number;
}

/**
 * Configuração de uma seção de menu
 */
export interface MenuSectionConfig {
  id: string;
  title: string;
  icon?: LucideIcon;
  items: MenuItemConfig[];
  show?: boolean | ((permissions: any) => boolean);
  order?: number;
}

/**
 * Esquema de cores customizado por módulo
 */
export interface ModuleColorScheme {
  badge: string;  // Classes Tailwind para badge (ex: 'bg-blue-100 text-blue-800')
  icon: string;   // Classes Tailwind para ícone background
  border: string; // Classes Tailwind para borda quando ativo
}

/**
 * Metadados de origem da configuração
 */
export interface SettingSourceInfo {
  type: 'core' | 'module';
  name: string;  // Nome do módulo/sistema (ex: 'sistema', 'atendimento', 'settings-system')
  portable?: boolean;  // Se é portável/reutilizável em outros projetos
  description?: string;  // Descrição da origem
  colors?: ModuleColorScheme;  // Cores personalizadas do módulo
  sourceIcon?: LucideIcon;  // Ícone personalizado para representar a origem
}

/**
 * Configuração de uma página de settings
 */
export interface SettingsPageConfig {
  id: string;
  label: string;
  icon?: LucideIcon;
  component: ComponentType<any> | LazyExoticComponent<ComponentType<any>>;
  description?: string;
  category?: string; // Categoria/módulo ao qual pertence (ex: "Atendimento", "Sistema")
  badge?: string; // Badge de versão/status (ex: "v2.0", "Beta")
  show?: boolean | ((permissions: any) => boolean);
  order?: number;
  children?: SettingsPageConfig[];
  source?: SettingSourceInfo; // NOVO: Metadados de origem (core vs módulo)
}

/**
 * Configuração de uma rota do módulo
 */
export interface RouteConfig {
  path: string;
  component: ComponentType<any> | LazyExoticComponent<ComponentType<any>>; // Componente React (pode ser lazy)
  isIndex?: boolean; // Se é rota index (/)
  requiresAuth?: boolean; // Default true
  children?: RouteConfig[];
}

/**
 * Configuração de um módulo
 */
export interface ModuleConfig {
  id: string;
  name: string;
  version: string;
  description?: string;
  
  // Rotas que este módulo contribui (serão registradas automaticamente)
  routes?: RouteConfig[];
  
  // Menu items que este módulo contribui
  menu?: MenuItemConfig[];
  
  // Páginas de configuração que este módulo contribui
  settings?: SettingsPageConfig[];
  
  // Permissões necessárias para acessar o módulo
  permissions?: string[];
  
  // Ordem de carregamento (menor = primeiro)
  order?: number;
  
  // Se o módulo está ativo
  enabled?: boolean;
}

/**
 * Resultado do carregamento de módulos
 */
export interface LoadedModules {
  modules: Map<string, ModuleConfig>;
  menuItems: MenuItemConfig[];
  settingsPages: SettingsPageConfig[];
}

/**
 * Opções para carregar módulos
 */
export interface ModuleLoaderOptions {
  includeDisabled?: boolean;
  filterByPermissions?: boolean;
  permissions?: any;
}

/**
 * Informações detalhadas de um módulo
 */
export interface ModuleInfo {
  id: string;
  name: string;
  description: string;
  version?: string;
  status: 'active' | 'inactive' | 'error';
  features: string[];
  settingsCount: number;
  menuItemsCount: number;
  dependencies?: string[];
  author?: string;
}

/**
 * Settings agrupados por categoria
 */
export interface SettingsByCategory {
  [category: string]: SettingsPageConfig[];
}

