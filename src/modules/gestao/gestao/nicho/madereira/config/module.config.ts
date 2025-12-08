/**
 * Configuração Principal do Módulo Gestão
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { gestaoMenuConfig } from './menu.config';
import { gestaoSettingsConfig } from './settings.config';

const GestaoPage = lazy(() => import('../pages/Gestao'));

export const gestaoModuleConfig: ModuleConfig = {
  id: 'gestao',
  name: 'Gestão',
  version: '1.0.0',
  description: 'Módulo de gestão empresarial - 100% auto contido',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'gestao',
  area: 'gestao',
  
  routes: [
    {
      path: '/gestao',
      component: GestaoPage,
      requiresAuth: true
    }
  ],
  menu: gestaoMenuConfig,
  settings: gestaoSettingsConfig,
  order: 9,
  enabled: true
};

export default gestaoModuleConfig;

