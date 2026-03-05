import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { Calculator } from 'lucide-react';

export const precificacaoMenuConfig: MenuItemConfig[] = [
  {
    id: 'precificacao',
    label: 'Precificação',
    path: '/precificacao',
    icon: Calculator,
    description: 'Sistema de precificação - Madeiras',
    show: (permissions) => ModuleAccessService.canAccessSync('precificacao', permissions),
    order: 11
  }
];





