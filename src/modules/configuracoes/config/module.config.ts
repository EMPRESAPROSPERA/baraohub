/**
 * Configuração Principal do Módulo Configurações
 * 
 * Módulo agregador de menu que também registra rotas para páginas do core.
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/module-loader';
import { configuracoesMenuConfig } from './menu.config';

// Páginas do CORE (infraestrutura)
const ModulesOverview = lazy(() => import('@/core/module-loader/pages/ModulesOverview'));
const DynamicSettingsPage = lazy(() => import('@/core/settings-system/pages/DynamicSettingsPage'));
const DebugAndSettingsPage = lazy(() => import('@/core/debug-control/pages/DebugAndSettingsPage'));
const MediaDebugPage = lazy(() => import('@/core/debug-control/pages/MediaDebug'));

// Páginas de usuários (core/users)
const UserPermissionsPage = lazy(() => import('@/core/users/pages/UserPermissionsPage'));
const RoleManagementPage = lazy(() => import('@/core/users/pages/RoleManagementPage'));
const UserManagementPage = lazy(() => import('@/core/users/pages/UserManagementPage'));
const ApiKeysPage = lazy(() => import('@/core/users/pages/ApiKeysPage'));

export const configuracoesModuleConfig: ModuleConfig = {
  id: 'configuracoes',
  name: 'Configurações',
  version: '2.0.0',
  description: 'Menu agregador de configurações do sistema',
  
  // Rotas para páginas do CORE (não tem páginas próprias)
  // TODAS as rotas core usam o prefixo /configuracoes/ para consistência
  routes: [
    // Rotas do core/module-loader
    {
      path: '/configuracoes/modules-overview',
      component: ModulesOverview,
      requiresAuth: true
    },
    
    // Rotas do core/settings-system
    {
      path: '/configuracoes/integracoes',
      component: DynamicSettingsPage,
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
      path: '/configuracoes/permissoes',
      component: UserPermissionsPage,
      requiresAuth: true
    },
    {
      path: '/configuracoes/roles',
      component: RoleManagementPage,
      requiresAuth: true
    },
    {
      path: '/configuracoes/usuarios',
      component: UserManagementPage,
      requiresAuth: true
    },
    {
      path: '/configuracoes/api-keys',
      component: ApiKeysPage,
      requiresAuth: true
    }
  ],
  
  // Menu que agrupa configs de diferentes módulos
  menu: configuracoesMenuConfig,
  
  order: 100, // Carregar por último
  enabled: true
};

export default configuracoesModuleConfig;
