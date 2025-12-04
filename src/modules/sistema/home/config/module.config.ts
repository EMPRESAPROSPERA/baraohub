/**
 * Configuração Principal do Módulo Dashboard
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { dashboardMenuConfig } from './menu.config';
import { dashboardSettingsConfig } from './settings.config';

/**
 * Lazy load da página do módulo
 * 
 * NOTA: Lazy loading mantido para performance (reduz bundle inicial)
 * Erro "Cannot convert object to primitive value" em dev mode é conhecido e suprimido.
 * Veja: docs/DEV_MODE_KNOWN_ISSUES.md
 */
const IndexPage = lazy(() => import('../pages/Index'));

export const homeModuleConfig: ModuleConfig = {
  id: 'home',
  name: 'Home',
  version: '1.0.0',
  description: 'Módulo de Dashboard principal - 100% auto contido',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'sistema',
  area: 'home',
  
  routes: [
    {
      path: '/',
      component: IndexPage,
      isIndex: true,
      requiresAuth: true
    }
  ],

  featureFlag: 'core.home',

  menu: dashboardMenuConfig,
  settings: dashboardSettingsConfig,
  order: 1,
  enabled: true
};

export default homeModuleConfig;

