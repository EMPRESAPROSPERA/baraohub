/**
 * Configuração de Menu - Módulo Configurações
 * 
 * Menu agregador que organiza links para configurações de diferentes módulos
 */

import { MenuItemConfig } from '@/core/module-loader';
import { ModuleAccessService } from '@/core/users/services/moduleAccessService';
import { Settings } from 'lucide-react';

export const configuracoesMenuConfig: MenuItemConfig[] = [
  {
    id: 'configuracoes',
    label: 'Configurações',
    icon: Settings,
    description: 'Configurações do sistema',
    show: (permissions) => ModuleAccessService.canAccessSync('configuracoes', permissions),
    children: [
      // CRM (módulo comercial)
      {
        id: 'config-crm',
        label: 'CRM Settings',
        path: '/comercial/crm-settings',
        show: (permissions) => {
          const canAccessCRM = permissions?.can_access_crm === true;
          const isMarketingOnly = permissions?.role === 'marketing';
          return canAccessCRM && !isMarketingOnly;
        }
      },
      
      // Materiais de Apoio (módulo comercial)
      {
        id: 'config-materiais',
        label: 'Materiais de Apoio',
        path: '/comercial/materiais-apoio',
        show: (permissions) => {
          const canAccessCRM = permissions?.can_access_crm === true;
          const isMarketingOnly = permissions?.role === 'marketing';
          return canAccessCRM && !isMarketingOnly;
        }
      },
      
      // Integrações - aponta para DynamicSettingsPage que agrega tudo
      {
        id: 'config-integracoes',
        label: 'Integrações',
        path: '/configuracoes/integracoes',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },
      
      // Debug (core)
      {
        id: 'config-debug',
        label: 'Debug e Configurações',
        path: '/configuracoes/debug',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },
      
      // Permissões (core)
      {
        id: 'config-permissoes',
        label: 'Permissões de Usuário',
        path: '/configuracoes/permissoes',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },
      
      // Usuários (core)
      {
        id: 'config-usuarios',
        label: 'Gestão de Usuários',
        path: '/configuracoes/usuarios',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },
      
      // Chaves API (core)
      {
        id: 'config-api-keys',
        label: 'Chaves API',
        path: '/configuracoes/api-keys',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },
      
      // Overview de Módulos (core)
      {
        id: 'config-modulos',
        label: 'Visão Geral de Módulos',
        path: '/configuracoes/modules-overview',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      }
    ],
    order: 100
  }
];
