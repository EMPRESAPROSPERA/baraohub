/**
 * Configuração Principal do Módulo Logística
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { logisticaMenuConfig } from './menu.config';
import { logisticaSettingsConfig } from './settings.config';

const LogisticaPage = lazy(() => import('../pages/LogisticaPage'));

export const logisticaModuleConfig: ModuleConfig = {
  id: 'logistica',
  name: 'Logística',
  version: '1.0.0',
  description: 'Gestão de logística e entregas',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'erp',
  area: 'logistica',
  
  routes: [
    {
      path: '/logistica',
      component: LogisticaPage,
      requiresAuth: true,
      useLayout: true
    }
  ],

  
  featureFlag: 'lumber.logistica',

  
  menu: logisticaMenuConfig,
  settings: logisticaSettingsConfig,
  order: 9,
  enabled: true
};

export default logisticaModuleConfig;

