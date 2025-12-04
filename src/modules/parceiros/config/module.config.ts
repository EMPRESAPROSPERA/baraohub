/**
 * Configuração Principal do Módulo Parceiros
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { parceirosMenuConfig } from './menu.config';
import { parceirosSettingsConfig } from './settings.config';

const ParceirosPage = lazy(() => import('../pages/Parceiros'));

export const parceirosModuleConfig: ModuleConfig = {
  id: 'parceiros',
  name: 'Parceiros',
  version: '1.0.0',
  description: 'Módulo de gestão de parceiros - 100% auto contido',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'parcerias',
  area: 'parceiros',
  
  routes: [
    {
      path: '/parceiros',
      component: ParceirosPage,
      requiresAuth: true
    }
  ],
  menu: parceirosMenuConfig,
  settings: parceirosSettingsConfig,
  order: 6,
  enabled: true
};

export default parceirosModuleConfig;

