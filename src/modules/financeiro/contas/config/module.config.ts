/**
 * Configuração Principal do Módulo Financeiro
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { financeiroMenuConfig } from './menu.config';
import { financeiroSettingsConfig } from './settings.config';

const FinanceiroPage = lazy(() => import('../pages/Financeiro'));

export const financeiroModuleConfig: ModuleConfig = {
  id: 'financeiro',
  name: 'Financeiro',
  version: '1.0.0',
  description: 'Módulo de gestão financeira - 100% auto contido',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'erp',
  area: 'financeiro',
  
  routes: [
    {
      path: '/financeiro',
      component: FinanceiroPage,
      requiresAuth: true,
      useLayout: false
    }
  ],
  menu: financeiroMenuConfig,
  settings: financeiroSettingsConfig,
  order: 4,
  enabled: true
};

export default financeiroModuleConfig;

