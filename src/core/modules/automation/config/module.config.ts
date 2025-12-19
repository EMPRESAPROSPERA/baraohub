import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { automationsMenuConfig } from './menu.config';
import { automationsSettingsConfig } from './settings.config';

const AutomationBuilderPage = lazy(() => import('../pages/AutomationBuilderPage'));

export const coreAutomationsModuleConfig: ModuleConfig = {
  id: 'automation',
  name: 'Automações',
  version: '1.0.0',
  description: 'Construtor de fluxos reutilizáveis usando o design system do core',
  system: 'sistema',
  area: 'automation',
  routes: [
    {
      path: '/automations/builder',
      component: AutomationBuilderPage,
      requiresAuth: true,
      useLayout: true
    }
  ],
  menu: automationsMenuConfig,
  settings: automationsSettingsConfig,
  enabled: true,
  order: 32,
  featureFlag: 'core.automation'
};

export default coreAutomationsModuleConfig;
