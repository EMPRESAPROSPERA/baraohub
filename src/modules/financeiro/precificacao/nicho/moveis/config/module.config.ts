/**
 * Configuração Principal do Módulo Precificação Móveis
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { precificacaoMoveisMenuConfig } from './menu.config';
import { precificacaoMoveisSettingsConfig } from './settings.config';

const PrecificacaoMoveisPage = lazy(() => import('../pages/PrecificacaoMoveis'));

export const precificacaoMoveisModuleConfig: ModuleConfig = {
  id: 'precificacao-moveis',
  name: 'Precificação Loja de Móveis',
  version: '1.0.0',
  description: 'Sistema de precificação para Loja de Móveis',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'precificacao',
  area: 'precificacao-moveis',
  
  routes: [
    {
      path: '/precificacao-moveis',
      component: PrecificacaoMoveisPage,
      requiresAuth: true,
      useLayout: true
    }
  ],

  featureFlag: 'lumber.precificacao',

  menu: precificacaoMoveisMenuConfig,
  settings: precificacaoMoveisSettingsConfig,
  order: 12,
  enabled: true
};

export default precificacaoMoveisModuleConfig;
