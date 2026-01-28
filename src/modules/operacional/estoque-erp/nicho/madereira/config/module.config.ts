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
  area: 'estoque',
  
  routes: [
    {
      path: '/estoque',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    },
    {
      path: '/estoque/catalogo',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    },
    {
      path: '/estoque/catalogo/produtos',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    },
    {
      path: '/estoque/catalogo/categorias',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    },
    {
      path: '/estoque/catalogo/tags',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    },
    // Estoque Operation Routes
    {
      path: '/estoque/dof',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    },
    {
      path: '/estoque/entrada',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    },
    {
      path: '/estoque/saida',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    },
    {
      path: '/estoque/movimentacoes',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    },
    {
      path: '/estoque/inventario',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    },
    {
      path: '/estoque/madeiras',
      component: EstoquePage,
      requiresAuth: true,
      useLayout: true
    }
  ],

  featureFlag: 'lumber.estoque',
  
  menu: estoqueMenuConfig,
  settings: estoqueSettingsConfig,
  order: 5,
  enabled: true
};

export default estoqueModuleConfig;
