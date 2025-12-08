/**
 * Configuração Principal do Módulo Produção
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { producaoMenuConfig } from './menu.config';
import { producaoSettingsConfig } from './settings.config';

const ProducaoPage = lazy(() => import('../pages/ProducaoPage'));

export const producaoModuleConfig: ModuleConfig = {
  id: 'producao',
  name: 'Produção',
  version: '1.0.0',
  description: 'Gestão de produção e ordens de serviço',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'erp',
  area: 'producao',
  
  routes: [
    {
      path: '/producao',
      component: ProducaoPage,
      requiresAuth: true,
      useLayout: true
    }
  ],

  
  featureFlag: 'lumber.producao',

  
  menu: producaoMenuConfig,
  settings: producaoSettingsConfig,
  order: 6,
  enabled: true
};

export default producaoModuleConfig;

