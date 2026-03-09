/**
 * Configuração de Menu - Módulo Configurações
 * 
 * Menu agregador que organiza links para configurações de diferentes módulos
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { Bot, Download, Paintbrush, Settings, Shield, Wrench } from 'lucide-react';

export const configuracoesMenuConfig: MenuItemConfig[] = [
  {
    id: 'configuracoes',
    label: 'Configurações',
    icon: Settings,
    description: 'Configurações do sistema',
    show: (permissions) => ModuleAccessService.canAccessSync('configuracoes', permissions),
    children: [
      // ============ MÓDULOS (em cima - configurações específicas) ============
      
      // 1. CRM Settings
      {
        id: 'config-crm',
        label: 'CRM Settings',
        path: '/comercial/crm-settings',
        group: 'modulo',
        show: (permissions) => {
          const canAccessCRM = permissions?.can_access_crm === true;
          const isMarketingOnly = permissions?.role === 'marketing';
          return canAccessCRM && !isMarketingOnly;
        }
      },
      
      // 2. Materiais de Apoio (Configuração de Atendimento)
      {
        id: 'config-materiais',
        label: 'Materiais de Apoio',
        path: '/comercial/materiais-apoio',
        group: 'modulo',
        show: (permissions) => {
          const canAccessCRM = permissions?.can_access_crm === true;
          const isMarketingOnly = permissions?.role === 'marketing';
          return canAccessCRM && !isMarketingOnly;
        }
      },
      
      // ============ CORE (embaixo - configurações do sistema) ============
      
      // 3. Usuários e Permissões
      {
        id: 'config-usuarios',
        label: 'Usuários',
        path: '/configuracoes/usuarios',
        group: 'core',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },

      // 3.5 Gerenciador de Inteligência Artificial
      {
        id: 'config-ia',
        label: 'Inteligência Artificial',
        icon: Bot,
        path: '/configuracoes/ia',
        group: 'core',
        show: (permissions) => permissions?.role === 'superadmin' // Apenas superadmin acessa chaves secretas
      },

      // 4. Empresas e escopos
      {
        id: 'config-empresas',
        label: 'Empresas',
        path: '/configuracoes/empresas',
        group: 'core',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },
      
      // 4.5 Design System (Gestão Geral de Temas)
      {
        id: 'config-design-system',
        label: 'Design System',
        path: '/configuracoes/design-system',
        icon: Paintbrush,
        group: 'core',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },

      // 4.6 Permissões (Role Manager - Divi Style)
      {
        id: 'config-roles',
        label: 'Permissões',
        path: '/configuracoes/permissoes',
        icon: 'Shield',
        group: 'core', 
        show: (permissions) => permissions?.isSuperAdmin === true
      },

      // 4.7 System Assistant
      {
        id: 'config-system-assistant',
        label: 'System Assistant',
        path: '/configuracoes/system-assistant',
        icon: 'Wrench',
        group: 'core',
        show: (permissions) => permissions?.isSuperAdmin === true
      },
      
      // 5. Visão Geral de Módulos
      {
        id: 'config-modulos',
        label: 'Módulos',
        path: '/configuracoes/modules-overview',
        group: 'core',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },
      
      // 6. Integrações - DynamicSettingsPage que agrega outras configs
      {
        id: 'config-integracoes',
        label: 'Integrações',
        path: '/configuracoes/integracoes',
        group: 'core',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },
      
      // 7. Instalação de Módulos
      {
        id: 'config-instalacao',
        label: 'Instalação',
        path: '/configuracoes/instalacao',
        group: 'core',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      },
      
      // 8. Debug
      {
        id: 'config-debug',
        label: 'Debug',
        path: '/configuracoes/debug',
        group: 'core',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
      }
    ],
    order: 100
  }
];
