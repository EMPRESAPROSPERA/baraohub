/**
 * Configuração Principal do Módulo Relatórios
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { relatoriosMenuConfig } from './menu.config';
import { relatoriosSettingsConfig } from './settings.config';

const RelatoriosPage = lazy(() => import('../pages/Relatorios'));

export const relatoriosModuleConfig: ModuleConfig = {
  id: 'relatorios',
  name: 'Relatórios',
  version: '1.0.0',
  description: 'Relatórios e análises do sistema',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'sistema',
  area: 'relatorios',
  
  routes: [
    {
      path: '/relatorios',
      component: RelatoriosPage,
      requiresAuth: true,
      useLayout: true
    }
  ],
  
  menu: relatoriosMenuConfig,
  settings: relatoriosSettingsConfig,
  order: 10,
  enabled: true
};

export default relatoriosModuleConfig;

