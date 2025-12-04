/**
 * Configuração Principal do Módulo Marketing
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { marketingMenuConfig } from './menu.config';
import { marketingSettingsConfig } from './settings.config';

// Lazy load da página do módulo (agora dentro do módulo)
const MarketingPage = lazy(() => import('../pages/Marketing'));

export const marketingModuleConfig: ModuleConfig = {
  id: 'marketing',
  name: 'Marketing',
  version: '1.0.0',
  description: 'Módulo de gestão de marketing - 100% auto contido',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'marketing',
  area: 'marketing',
  
  routes: [
    {
      path: '/marketing',
      component: MarketingPage,
      requiresAuth: true
    }
  ],

  featureFlag: 'core.marketing',

  menu: marketingMenuConfig,
  settings: marketingSettingsConfig,
  order: 5,
  enabled: true
};

export default marketingModuleConfig;

