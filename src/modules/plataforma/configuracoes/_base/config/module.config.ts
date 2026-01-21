/**
 * Configuração Principal do Módulo Configurações
 * 
 * Módulo agregador de menu que também registra rotas para páginas do core.
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { configuracoesMenuConfig } from './menu.config';

/**
 * Páginas do CORE (infraestrutura)
 * 
 * NOTA: DynamicSettingsPage e DebugAndSettingsPage NÃO usam lazy
 * pois são páginas que RENDERIZAM outros componentes lazy
 * (causaria erro "Cannot convert object to primitive value" em dev mode)
 * 
 * Outras páginas mantêm lazy para performance.
 * Veja: docs/DEV_MODE_KNOWN_ISSUES.md
 */
// Páginas sem lazy (renderizam outros componentes)
import { DynamicSettingsPage } from '@/core/modules/settings-system/pages/DynamicSettingsPage';
import DebugAndSettingsPage from '@/core/modules/debug-control/pages/DebugAndSettingsPage';
import InstallationPage from '@/core/modules/installation/pages/InstallationPage';

// Páginas com lazy (performance)
const ModulesOverview = lazy(() => import('@/core/systems/module-loader/pages/ModulesOverview'));
const MediaDebugPage = lazy(() => import('@/core/modules/debug-control/pages/MediaDebug'));
const UserManagementPage = lazy(() => import('@/core/modules/users/pages/UserManagementPage'));
const CompanyManagementPage = lazy(() => import('@/core/modules/company-management/pages/CompanyManagementPage'));
const ThemeCustomizer = lazy(() => import('../pages/ThemeCustomizer'));
const RoleManager = lazy(() => import('../pages/RoleManager'));
const SystemAssistant = lazy(() => import('../pages/SystemAssistant'));
const Configuracoes = lazy(() => import('../pages/Configuracoes'));

export const configuracoesModuleConfig: ModuleConfig = {
  id: 'configuracoes',
  name: 'Configurações',
  version: '2.0.0',
  description: 'Menu agregador de configurações do sistema',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'sistema',
  area: 'configuracoes',
  
  // Rotas para páginas do CORE (não tem páginas próprias)
  // TODAS as rotas core usam o prefixo /configuracoes/ para consistência
  routes: [
    // Rota Principal (Desabilita layout automático pois já possui layout interno)
    {
      path: '/configuracoes',
      component: Configuracoes,
      requiresAuth: true,
      useLayout: false
    },
    // Rotas do core/module-loader
    {
      path: '/configuracoes/modules-overview',
      component: ModulesOverview,
      requiresAuth: true
    },
    
    // Rotas de gestão organizacional
    {
      path: '/configuracoes/empresas',
      component: CompanyManagementPage,
      requiresAuth: true
    },
    
    // Rotas do core/settings-system
    {
      path: '/configuracoes/integracoes',
      component: DynamicSettingsPage,
      requiresAuth: true
    },
    
    // Rotas do core/installation
    {
      path: '/configuracoes/instalacao',
      component: InstallationPage,
      requiresAuth: true
    },
    
    // Rotas do core/debug-control
    {
      path: '/configuracoes/debug',
      component: DebugAndSettingsPage,
      requiresAuth: true
    },
    {
      path: '/configuracoes/debug/media',
      component: MediaDebugPage,
      requiresAuth: true
    },
    
    // Rotas do core/users
    {
      path: '/configuracoes/usuarios',
      component: UserManagementPage,
      requiresAuth: true
    },
    
    // Rotas do Design System
    {
      path: '/configuracoes/design-system',
      component: ThemeCustomizer,
      requiresAuth: true
    },
    
    // Configuração de Papéis (Role Manager - Divi Style)
    {
      path: '/configuracoes/permissoes',
      component: RoleManager,
      requiresAuth: true
    },
    
    // System Assistant (Divi Assistant Replica)
    {
      path: '/configuracoes/system-assistant',
      component: SystemAssistant,
      requiresAuth: true
    }
    // REMOVIDO: /configuracoes/permissoes (duplicado - está em /usuarios aba "Usuários")
    // REMOVIDO: /configuracoes/roles (duplicado - está em /usuarios aba "Roles")
    // REMOVIDO: /configuracoes/api-keys (movido para /integracoes como aba)
  ],
  
  // Menu que agrupa configs de diferentes módulos
  menu: configuracoesMenuConfig,
  
  order: 100, // Carregar por último
  enabled: true
};

export default configuracoesModuleConfig;
