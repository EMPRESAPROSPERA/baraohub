/**
 * Configuração de Menu - Módulo Financeiro
 * 
 * Define os itens de menu que este módulo contribui para o sistema
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { DollarSign } from 'lucide-react';

export const financeiroMenuConfig: MenuItemConfig[] = [
  {
    id: 'financeiro',
    label: 'Financeiro',
    path: '/financeiro',
    icon: DollarSign,
    description: 'Gestão financeira',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('financeiro', permissions);
    },
    order: 4
  }
];

