/**
 * Configuração de Menu - Módulo Produção
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { Factory } from 'lucide-react';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';

export const producaoMenuConfig: MenuItemConfig[] = [
  {
    id: 'producao',
    label: 'Produção',
    path: '/producao',
    icon: Factory,
    description: 'Gestão de produção',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('producao', permissions);
    },
    order: 6
  }
];

