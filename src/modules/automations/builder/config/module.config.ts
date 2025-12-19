import { lazy } from 'react';
import { ModuleConfig, MenuItemConfig } from '@/core/systems/module-loader';
import { Workflow } from 'lucide-react';

const AutomationBuilderPage = lazy(() => import('../pages/AutomationBuilderPage'));

export const automationsMenu: MenuItemConfig[] = [
  {
    id: 'automations',
    label: 'Automações',
    icon: Workflow,
    path: '/automations/builder',
    description: 'Canvas de fluxos internos com triggers, condições e ações',
  },
];

export const automationsModuleConfig: ModuleConfig = {
  id: 'automations',
  name: 'Automações',
  version: '0.1.0',
  description: 'Builder de fluxos internos baseado em nós e conexões',
  system: 'sistema',
  area: 'automations',
  routes: [
    {
      path: '/automations/builder',
      component: AutomationBuilderPage,
      requiresAuth: true,
    },
  ],
  menu: automationsMenu,
  featureFlag: 'automations.builder',
  order: 20,
  enabled: true,
};

export default automationsModuleConfig;
