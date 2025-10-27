/**
 * Configuração de Menu - Módulo Planejamento
 * 
 * Define os itens de menu que este módulo contribui para o sistema
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { Target } from 'lucide-react';

export const planejamentoMenuConfig: MenuItemConfig[] = [
  {
    id: 'planejamento',
    label: 'Planejamento',
    path: '/planejamento',
    icon: Target,
    description: 'Planejamento estratégico',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('planejamento', permissions);
    },
    order: 8
  }
];

