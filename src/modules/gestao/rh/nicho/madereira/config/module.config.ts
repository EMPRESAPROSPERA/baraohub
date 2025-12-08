/**
 * Configuração Principal do Módulo RH
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { rhMenuConfig } from './menu.config';
import { rhSettingsConfig } from './settings.config';

const RHPage = lazy(() => import('../pages/RHPage'));

export const rhModuleConfig: ModuleConfig = {
  id: 'rh',
  name: 'Recursos Humanos',
  version: '1.0.0',
  description: 'Gestão de recursos humanos e processos seletivos',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'hr',
  area: 'rh',
  
  routes: [
    {
      path: '/rh',
      component: RHPage,
      requiresAuth: true,
      useLayout: true
    }
  ],
  
  menu: rhMenuConfig,
  settings: rhSettingsConfig,
  order: 7,
  enabled: true
};

export default rhModuleConfig;

