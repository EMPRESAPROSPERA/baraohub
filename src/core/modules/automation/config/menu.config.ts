import { MenuItemConfig } from '@/core/systems/module-loader';
import { Workflow } from 'lucide-react';

export const automationsMenuConfig: MenuItemConfig[] = [
  {
    id: 'automation-builder',
    label: 'Automações',
    path: '/automations/builder',
    icon: Workflow,
    description: 'Construa fluxos conectados ao core',
    order: 32
  }
];

export default automationsMenuConfig;
