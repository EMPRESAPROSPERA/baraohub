/**
 * Configuração de Menu - Módulo Estoque
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { Package } from 'lucide-react';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';

export const estoqueMenuConfig: MenuItemConfig[] = [
  {
    id: 'estoque',
    label: 'Estoque',
    path: '/estoque',
    icon: Package,
    description: 'Gestão de estoque e inventário',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('estoque', permissions);
    },
    order: 5
  }
];

