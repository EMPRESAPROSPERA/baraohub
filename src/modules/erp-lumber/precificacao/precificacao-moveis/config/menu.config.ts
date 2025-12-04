import { MenuItemConfig } from '@/core/systems/module-loader';
import { Sofa } from 'lucide-react';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';

export const precificacaoMoveisMenuConfig: MenuItemConfig[] = [
  {
    id: 'precificacao-moveis',
    label: 'Precificação Móveis',
    path: '/precificacao-moveis',
    icon: Sofa,
    description: 'Sistema de precificação - Móveis',
    show: (permissions) => ModuleAccessService.canAccessSync('precificacao-moveis', permissions),
    order: 12
  }
];

