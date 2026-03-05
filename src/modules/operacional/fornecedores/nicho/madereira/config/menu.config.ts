import { MenuItemConfig } from '@/core/systems/module-loader';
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

