/**
 * Configuração Principal do Módulo Pós-venda
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { posVendaMenuConfig } from './menu.config';
import { posVendaSettingsConfig } from './settings.config';

const PosVendaPage = lazy(() => import('../pages/PosVenda'));

export const posVendaModuleConfig: ModuleConfig = {
  id: 'pos-venda',
  name: 'Pós-venda',
  version: '1.0.0',
  description: 'Módulo de gestão de pós-venda - 100% auto contido',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'crm',
  area: 'pos-venda',
  
  routes: [
    {
      path: '/pos-venda',
      component: PosVendaPage,
      requiresAuth: true
    }
  ],
  menu: posVendaMenuConfig,
  settings: posVendaSettingsConfig,
  order: 3,
  enabled: true
};

export default posVendaModuleConfig;

