/**
 * Configuração de Menu - Módulo Pós-venda
 * 
 * Define os itens de menu que este módulo contribui para o sistema
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { UserCheck } from 'lucide-react';

export const posVendaMenuConfig: MenuItemConfig[] = [
  {
    id: 'pos-venda',
    label: 'Pós-venda',
    path: '/pos-venda',
    icon: UserCheck,
    description: 'Gestão de pós-venda e relacionamento',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('pos-venda', permissions);
    },
    order: 3
  }
];

