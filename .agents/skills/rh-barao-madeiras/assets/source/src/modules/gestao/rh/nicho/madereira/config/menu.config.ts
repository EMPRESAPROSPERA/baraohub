/**
 * Configuração de Menu - Módulo RH
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { Users } from 'lucide-react';

export const rhMenuConfig: MenuItemConfig[] = [
  {
    id: 'rh',
    label: 'RH',
    path: '/rh',
    icon: Users,
    description: 'Recursos Humanos',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('rh', permissions);
    },
    order: 7
  }
];

