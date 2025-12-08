/**
 * Configuração de Menu - Módulo Marketing
 * 
 * Define os itens de menu que este módulo contribui para o sistema
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { Megaphone } from 'lucide-react';

export const marketingMenuConfig: MenuItemConfig[] = [
  {
    id: 'marketing',
    label: 'Marketing',
    path: '/marketing',
    icon: Megaphone,
    description: 'Marketing e campanhas com IA',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('marketing', permissions);
    },
    order: 5
  }
];


