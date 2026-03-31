// @ts-nocheck
/**
 * Tipos para o Sistema de Módulos
 * Define as interfaces para configuração de módulos, menus e settings
 */

import { ComponentType, LazyExoticComponent, ReactNode } from 'react';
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
  show?: boolean | ((permissions: unknown) => boolean);
  order?: number;
  
  /**
   * Grupo ao qual este item pertence (para separação visual em submenus)
   * Exemplo: 'core', 'modulo', 'comercial', etc.
   */
  group?: string;
}

/**
 * Configuração de uma seção de menu
 */
export interface MenuSectionConfig {
  id: string;
  title: string;
  icon?: LucideIcon;
  items: MenuItemConfig[];
  show?: boolean | ((permissions: unknown) => boolean);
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
  component: ComponentType<unknown> | LazyExoticComponent<ComponentType<unknown>>;
  description?: string;
  category?: string; // Categoria/módulo ao qual pertence (ex: "Atendimento", "Sistema")
  badge?: string; // Badge de versão/status (ex: "v2.0", "Beta")
  show?: boolean | ((permissions: unknown) => boolean);
  order?: number;
  children?: SettingsPageConfig[];
  source?: SettingSourceInfo; // NOVO: Metadados de origem (core vs módulo)
  
  /**
   * Grupo ao qual este settings pertence (para separação visual nas abas)
   * 'core' = Configurações do sistema base
   * 'modulo' = Configurações de módulos específicos
   */
  group?: 'core' | 'modulo' | string;
}

/**
 * Configuração de uma rota do módulo
 */
export interface RouteConfig {
  path: string;
  component: ComponentType<unknown> | LazyExoticComponent<ComponentType<unknown>>; // Componente React (pode ser lazy)
  isIndex?: boolean; // Se é rota index (/)
  requiresAuth?: boolean; // Default true
  useLayout?: boolean; // Se deve usar ModularLayout (default true)
  children?: RouteConfig[];
}

/**
 * Configuração de uma migration de banco de dados
 */
export interface MigrationConfig {
  id: string;
  name: string;
  description: string;
  sqlContent: string; // Conteúdo SQL da migration
  category: 'schema' | 'security' | 'storage' | 'seeds';
  dependencies?: string[]; // IDs de migrations que devem rodar antes
}

/**
 * Configuração de banco de dados de um módulo
 */
export interface DatabaseConfig {
  migrations: MigrationConfig[];
  hasMigrations: boolean;
  requiresCore: boolean; // Se requer Core Database instalado primeiro
  description?: string;
  tables?: string[]; // Lista de tabelas que este módulo cria (para verificação)
  
  // Suporte a submódulos (para super módulos como Comercial)
  submodules?: Array<{
    id: string;
    name: string;
    config: DatabaseConfig;
  }>;
  
  // ═══════════════════════════════════════════════════════════
  // VERIFICAÇÃO COMPLETA (opcional)
  // ═══════════════════════════════════════════════════════════
  verification?: {
    types?: string[]; // ENUMs e Types customizados
    functions?: string[]; // Funções PostgreSQL
    indexes?: Array<{ table: string; name: string }>; // Índices
    triggers?: Array<{ table: string; name: string }>; // Triggers
    rlsRequired?: string[]; // Tabelas que devem ter RLS
    policies?: Array<{ table: string; name: string }>; // Policies
    grants?: Array<{ table: string; privileges: string[] }>; // Permissões
  };
}

/**
 * Sistemas de Gestão disponíveis no sistema
 */
export type SystemType = 
  | 'crm'           // Customer Relationship Management
  | 'erp'           // Enterprise Resource Planning
  | 'hr'            // Human Resources
  | 'marketing'     // Marketing
  | 'gestao'        // Gestão
  | 'precificacao'  // Precificação
  | 'parcerias'     // Parcerias
  | 'sistema';      // Sistema (Core/Infrastructure)

/**
 * Configuração de um módulo
 */
export interface ModuleConfig {
  id: string;
  name: string;
  version: string;
  description?: string;
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  
  /**
   * Sistema de Gestão ao qual este módulo pertence
   * Nível 1 da hierarquia: CRM, ERP, HR, Marketing, etc.
   */
  system: SystemType;
  
  /**
   * Área funcional dentro do sistema
   * Nível 2 da hierarquia: Comercial, Financeiro, Produção, etc.
   */
  area: string;
  
  /**
   * Se este módulo é um supermódulo (agrupa submódulos)
   * Exemplo: Comercial agrupa CRM, Atendimento, Vendas, etc.
   */
  isSupermodule?: boolean;
  
  /**
   * IDs dos submódulos (se isSupermodule = true)
   * Exemplo: ['crm', 'atendimento', 'vendas', 'disparo', 'indicadores']
   */
  submodules?: string[];
  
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
  
  // Configuração de banco de dados (se o módulo usa database)
  database?: DatabaseConfig;

  /**
   * Feature Flag que controla a visibilidade deste módulo
   * Se definido, o módulo só será carregado se a flag estiver habilitada
   * Ex: 'core.crm', 'lumber.estoque'
   */
  featureFlag?: string;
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
  permissions?: unknown;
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

