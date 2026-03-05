/**
 * Configuração Principal do Módulo Planejamento
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { planejamentoMenuConfig } from './menu.config';
import { planejamentoSettingsConfig } from './settings.config';

// Lazy load da página do módulo (agora dentro do módulo)
const PlanejamentoPage = lazy(() => import('../pages/Planejamento'));

export const planejamentoModuleConfig: ModuleConfig = {
  id: 'planejamento',
  name: 'Planejamento',
  version: '1.0.0',
  description: 'Módulo de planejamento estratégico - 100% auto contido',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'gestao',
  area: 'planejamento',
  
  routes: [
    {
      path: '/planejamento',
      component: PlanejamentoPage,
      requiresAuth: true
    }
  ],
  menu: planejamentoMenuConfig,
  settings: planejamentoSettingsConfig,
  order: 8,
  enabled: true
};

export default planejamentoModuleConfig;

