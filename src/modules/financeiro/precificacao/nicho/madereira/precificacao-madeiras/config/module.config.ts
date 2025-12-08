/**
 * Configuração Principal do Módulo Precificação
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { precificacaoMenuConfig } from './menu.config';
import { precificacaoSettingsConfig } from './settings.config';

const PrecificacaoPage = lazy(() => import('../pages/PrecificacaoPage'));

export const precificacaoModuleConfig: ModuleConfig = {
  id: 'precificacao',
  name: 'Precificação',
  version: '1.0.0',
  description: 'Sistema de precificação para Madeiras',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'precificacao',
  area: 'precificacao-madeiras',
  
  routes: [
    {
      path: '/precificacao',
      component: PrecificacaoPage,
      requiresAuth: true,
      useLayout: true
    }
  ],

  
  featureFlag: 'lumber.precificacao',

  
  menu: precificacaoMenuConfig,
  settings: precificacaoSettingsConfig,
  order: 11,
  enabled: true
};

export default precificacaoModuleConfig;

