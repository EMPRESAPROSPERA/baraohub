/**
 * Configuração de Menu - Módulo Template
 * 
 * Define os itens de menu que este módulo adiciona à sidebar
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { FileText, Home, Settings, Users } from 'lucide-react';

export const templateMenuConfig: MenuItemConfig[] = [
  /**
   * Exemplo 1: Menu item simples
   */
  {
    id: 'template-dashboard',
    label: 'Dashboard Template',
    path: '/template/dashboard',
    icon: Home,
    description: 'Dashboard principal do template',
    
    /**
     * Função de visibilidade baseada em permissões
     * Retorna true/false para mostrar/ocultar
     */
    show: (permissions) => {
      return permissions?.is_admin === true;
    },
    
    order: 10
  },
  
  /**
   * Exemplo 2: Menu item com badge
   */
  {
    id: 'template-users',
    label: 'Usuários',
    path: '/template/users',
    icon: Users,
    badge: 'Beta',  // Badge opcional
    description: 'Gerenciar usuários do template',
    show: true,  // Sempre visível
    order: 20
  },
  
  /**
   * Exemplo 3: Menu com submenu
   */
  {
    id: 'template-reports',
    label: 'Relatórios',
    icon: FileText,
    // Sem path = não é clicável, apenas agrupa
    children: [
      {
        id: 'template-reports-sales',
        label: 'Vendas',
        path: '/template/reports/sales',
        show: true
      },
      {
        id: 'template-reports-customers',
        label: 'Clientes',
        path: '/template/reports/customers',
        show: true
      }
    ],
    order: 30
  }
];

/**
 * Se seu módulo não tem menu items:
 * export const seuModuloMenuConfig: MenuItemConfig[] = [];
 */



