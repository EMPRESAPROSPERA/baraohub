import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { FileText } from 'lucide-react';

export const relatoriosMenuConfig: MenuItemConfig[] = [
  {
    id: 'relatorios',
    label: 'Relatórios',
    path: '/relatorios',
    icon: FileText,
    description: 'Relatórios e análises',
    show: (permissions) => ModuleAccessService.canAccessSync('relatorios', permissions),
    order: 10
  }
];

