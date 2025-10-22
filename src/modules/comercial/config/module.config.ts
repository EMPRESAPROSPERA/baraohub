/**
 * Configuração Principal do Módulo Comercial
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/module-loader';
import { comercialMenuConfig } from './menu.config';

// Lazy load das páginas do módulo
const CRMPage = lazy(() => import('@/modules/comercial/crm/pages/CRMPage'));
const VendasPage = lazy(() => import('@/modules/comercial/vendas/pages/Vendas'));
const DisparoPage = lazy(() => import('@/modules/comercial/disparo/pages/Disparo'));
const AtendimentoLive = lazy(() => import('@/modules/comercial/atendimento/pages/AtendimentoLive'));
const IndicadoresPage = lazy(() => import('@/modules/comercial/indicadores/pages/Indicadores'));
const MateriaisApoioPage = lazy(() => import('@/modules/comercial/support-materials/pages/SupportMaterialsPage'));
const CRMSettings = lazy(() => import('@/modules/comercial/crm/pages/CRMSettings'));

export const comercialModuleConfig: ModuleConfig = {
  id: 'comercial',
  name: 'Comercial',
  version: '1.0.0',
  description: 'Módulo de gestão comercial e vendas',
  routes: [
    {
      path: '/comercial/crm',
      component: CRMPage,
      requiresAuth: true
    },
    {
      path: '/comercial/vendas',
      component: VendasPage,
      requiresAuth: true
    },
    {
      path: '/comercial/disparo',
      component: DisparoPage,
      requiresAuth: true
    },
    {
      path: '/comercial/atendimento-live',
      component: AtendimentoLive,
      requiresAuth: true
    },
    {
      path: '/comercial/indicadores',
      component: IndicadoresPage,
      requiresAuth: true
    },
    {
      path: '/comercial/materiais-apoio',
      component: MateriaisApoioPage,
      requiresAuth: true
    },
    {
      path: '/comercial/crm-settings',
      component: CRMSettings,
      requiresAuth: true
    }
  ],
  menu: comercialMenuConfig,
  order: 2,
  enabled: true
};

export default comercialModuleConfig;
