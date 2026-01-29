/**
 * Configuração Principal do Módulo Estoque
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { estoqueMenuConfig } from './menu.config';
import { estoqueSettingsConfig } from './settings.config';

const EstoquePage = lazy(() => import('../pages/Estoque'));

export const estoqueModuleConfig: ModuleConfig = {
  id: 'estoque',
  name: 'Estoque',
  version: '1.0.0',
  description: 'Gestão de estoque e inventário',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'erp',
  area: 'produtos',
  
  routes: [
    {
      path: '/produtos/estoque',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: false
    },
    // Estoque Operation Routes
    {
      path: '/produtos/estoque/dof',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: false
    },
    {
      path: '/produtos/estoque/entrada',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: false
    },
    {
      path: '/produtos/estoque/saida',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: false
    },
    {
      path: '/produtos/estoque/movimentacoes',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: false
    },
    {
      path: '/produtos/estoque/inventario',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: false
    }
  ],

  featureFlag: 'lumber.estoque',
  
  menu: estoqueMenuConfig,
  settings: estoqueSettingsConfig,
  order: 5,
  enabled: true
};

export default estoqueModuleConfig;
