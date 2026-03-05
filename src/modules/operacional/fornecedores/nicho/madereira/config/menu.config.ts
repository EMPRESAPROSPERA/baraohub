import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { Truck } from 'lucide-react';

export const fornecedoresMenuConfig: MenuItemConfig[] = [
  {
    id: 'fornecedores',
    label: 'Fornecedores',
    path: '/fornecedores',
    icon: Truck,
    description: 'Gestão de fornecedores',
    show: (permissions) => ModuleAccessService.canAccessSync('fornecedores', permissions),
    order: 8
  }
];

