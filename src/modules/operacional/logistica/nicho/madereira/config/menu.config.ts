import { MenuItemConfig } from '@/core/systems/module-loader';
import { PackageSearch } from 'lucide-react';

export const logisticaMenuConfig: MenuItemConfig[] = [
  {
    id: 'logistica',
    label: 'Logística',
    path: '/logistica',
    icon: PackageSearch,
    description: 'Gestão de logística',
    show: (permissions) => ModuleAccessService.canAccessSync('logistica', permissions),
    order: 9
  }
];

