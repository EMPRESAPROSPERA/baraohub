/**
 * Configuração de Menu - Módulo Indicações
 * 
 * Define os itens de menu que este módulo contribui para o sistema
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { TrendingUp } from 'lucide-react';

export const indicacoesMenuConfig: MenuItemConfig[] = [
  {
    id: 'indicacoes',
    label: 'Indicações',
    path: '/indicacoes',
    icon: TrendingUp,
    description: 'Gestão de indicações',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('indicacoes', permissions);
    },
    order: 7
  }
];

