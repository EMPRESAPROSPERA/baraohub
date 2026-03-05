import { MenuItemConfig } from '@/core/systems/module-loader';
import { Briefcase } from 'lucide-react';

export const gestaoInternaMenuConfig: MenuItemConfig[] = [
  {
    id: 'gestao-interna',
    label: 'Gestão Interna',
    path: '/gestao-interna',
    icon: Briefcase,
    description: 'Gestão interna e reuniões',
    show: (permissions) => ModuleAccessService.canAccessSync('gestao-interna', permissions),
    order: 13
  }
];

