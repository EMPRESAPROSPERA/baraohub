/**
 * Configuração Principal do Módulo Gestão Interna
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { gestaoInternaMenuConfig } from './menu.config';
import { gestaoInternaSettingsConfig } from './settings.config';

const GestaoInternaPage = lazy(() => import('../pages/GestaoInternaPage'));

export const gestaoInternaModuleConfig: ModuleConfig = {
  id: 'gestao-interna',
  name: 'Gestão Interna',
  version: '1.0.0',
  description: 'Gestão interna: atas, reuniões e planos de ação',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'gestao',
  area: 'gestao-interna',
  
  routes: [
    {
      path: '/gestao-interna',
      component: GestaoInternaPage,
      requiresAuth: true,
      useLayout: true
    }
  ],
  
  menu: gestaoInternaMenuConfig,
  settings: gestaoInternaSettingsConfig,
  order: 13,
  enabled: true
};

export default gestaoInternaModuleConfig;

