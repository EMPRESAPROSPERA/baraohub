import { MenuItemConfig } from '@/core/systems/module-loader';
import { FileText } from 'lucide-react';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';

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

