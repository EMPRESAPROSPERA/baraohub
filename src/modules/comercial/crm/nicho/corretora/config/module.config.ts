/**
 * Configuração do Módulo CRM - Nicho Corretora
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { crmCorretoraMenuConfig } from './menu.config';

const CRMPage = lazy(() => import('@/modules/comercial/crm/nicho/corretora/pages/CRMPage').then(module => ({ default: module.CRMPage })));

export const crmCorretoraModuleConfig: ModuleConfig = {
  id: 'comercial-crm-corretora',
  name: 'CRM - Corretora',
  version: '1.0.0',
  description: 'Gestão de funis e negócios para corretoras',
  
  system: 'comercial',
  area: 'crm',
  niche: 'corretora',
  
  routes: [
    {
      path: '/comercial/crm-corretora',
      component: CRMPage,
      requiresAuth: true
    }
  ],

  menu: crmCorretoraMenuConfig,
  order: 2,
  enabled: true
};

export default crmCorretoraModuleConfig;

