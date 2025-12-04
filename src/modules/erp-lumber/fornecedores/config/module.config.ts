/**
 * Configuração Principal do Módulo Fornecedores
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { fornecedoresMenuConfig } from './menu.config';
import { fornecedoresSettingsConfig } from './settings.config';

const FornecedoresPage = lazy(() => import('../pages/FornecedoresPage'));

export const fornecedoresModuleConfig: ModuleConfig = {
  id: 'fornecedores',
  name: 'Fornecedores',
  version: '1.0.0',
  description: 'Gestão de fornecedores e compras',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'erp',
  area: 'fornecedores',
  
  routes: [
    {
      path: '/fornecedores',
      component: FornecedoresPage,
      requiresAuth: true,
      useLayout: true
    }
  ],

  
  featureFlag: 'lumber.fornecedores',

  
  menu: fornecedoresMenuConfig,
  settings: fornecedoresSettingsConfig,
  order: 8,
  enabled: true
};

export default fornecedoresModuleConfig;

