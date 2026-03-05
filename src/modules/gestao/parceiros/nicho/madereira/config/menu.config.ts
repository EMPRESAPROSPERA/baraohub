/**
 * Configuração de Menu - Módulo Parceiros
 * 
 * Define os itens de menu que este módulo contribui para o sistema
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { Handshake } from 'lucide-react';

export const parceirosMenuConfig: MenuItemConfig[] = [
  {
    id: 'parceiros',
    label: 'Parceiros',
    path: '/parceiros',
    icon: Handshake,
    description: 'Gestão de parceiros',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('parceiros', permissions);
    },
    order: 6
  }
];

