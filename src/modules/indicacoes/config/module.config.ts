/**
 * Configuração Principal do Módulo Indicações
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { indicacoesMenuConfig } from './menu.config';
import { indicacoesSettingsConfig } from './settings.config';

const IndicacoesPage = lazy(() => import('../pages/Indicacoes'));

export const indicacoesModuleConfig: ModuleConfig = {
  id: 'indicacoes',
  name: 'Indicações',
  version: '1.0.0',
  description: 'Módulo de gestão de indicações - 100% auto contido',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'parcerias',
  area: 'indicacoes',
  
  routes: [
    {
      path: '/indicacoes',
      component: IndicacoesPage,
      requiresAuth: true
    }
  ],
  menu: indicacoesMenuConfig,
  settings: indicacoesSettingsConfig,
  order: 7,
  enabled: true
};

export default indicacoesModuleConfig;

