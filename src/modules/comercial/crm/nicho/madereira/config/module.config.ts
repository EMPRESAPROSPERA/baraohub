/**
 * Configuração Principal do Módulo Comercial
 */

import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { comercialMenuConfig } from './menu.config';
import { comercialSettingsConfig } from './settings.config';
import { crmDatabaseConfig } from '@/modules/comercial/crm/nicho/madereira/database/config';
// import { atendimentoDatabaseConfig } from '@/modules/plataforma/atendimento/_base/database/config'; // Módulo isolado
import { vendasDatabaseConfig } from '@/modules/comercial/vendas/nicho/madereira/database/config';
import { disparoDatabaseConfig } from '@/modules/comercial/disparo/_base/database/config';

/**
 * Lazy load das páginas do módulo
 * 
 * NOTA: Lazy loading mantido para performance crítica (~2-3MB de código)
 * - Reduz bundle inicial de ~5MB para ~2MB
 * - Melhora tempo de carregamento em ~5-10 segundos
 * 
 * AVISO: Em React 18 dev mode, pode aparecer erro "Cannot convert object to primitive value"
 * - Este é um bug CONHECIDO do React DevTools
 * - NÃO afeta funcionalidade
 * - NÃO aparece em produção (npm run build)
 * - Erro é suprimido por devModeErrorSuppressor.ts
 * 
 * Veja: docs/DEV_MODE_KNOWN_ISSUES.md
 */
const CRMPage = lazy(() => import('@/modules/comercial/crm/nicho/madereira/pages/CRMPage'));
const CRMSettings = lazy(() => import('@/modules/comercial/crm/nicho/madereira/pages/CRMSettings'));
const VendasPage = lazy(() => import('@/modules/comercial/vendas/nicho/madereira/pages/Vendas'));
const DisparoPage = lazy(() => import('@/modules/comercial/disparo/_base/pages/Disparo'));
// const AtendimentoLive = lazy(() => import('@/modules/plataforma/atendimento/_base/pages/AtendimentoLive')); // Módulo isolado
const IndicadoresPage = lazy(() => import('@/modules/gestao/indicadores/nicho/madereira/pages/Indicadores'));
const MateriaisApoioPage = lazy(() => import('../pages/SupportMaterialsPage'));
const ClientesMoveisPage = lazy(() => import('@/modules/comercial/clientes/nicho/moveis/pages/ClientesMoveis'));

export const comercialModuleConfig: ModuleConfig = {
  id: 'comercial',
  name: 'Comercial',
  version: '1.0.0',
  description: 'Super módulo de gestão comercial e vendas',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'crm',
  area: 'comercial',
  isSupermodule: true,
  submodules: ['crm', 'vendas', 'disparo', 'indicadores'], // atendimento removido (isolado)
  
  // Database config com submódulos
  database: {
    hasMigrations: true,
    requiresCore: true,
    description: 'Super módulo Comercial - CRM, Vendas, Disparo e Indicadores',
    tables: [], // Tabelas são definidas nos submódulos
    migrations: [], // Migrations são definidas nos submódulos
    submodules: [
      {
        id: 'crm',
        name: 'CRM',
        config: crmDatabaseConfig
      },
      // { // Módulo isolado
      //   id: 'atendimento',
      //   name: 'Atendimento Live',
      //   config: atendimentoDatabaseConfig
      // },
      {
        id: 'vendas',
        name: 'Vendas',
        config: vendasDatabaseConfig
      },
      {
        id: 'disparo',
        name: 'Disparo em Massa',
        config: disparoDatabaseConfig
      }
      // TODO: Adicionar Indicadores se necessário (usa tabelas compartilhadas)
    ]
  },
  
  routes: [
    {
      path: '/comercial/crm',
      component: CRMPage,
      requiresAuth: true
    },
    {
      path: '/comercial/crm-settings',
      component: CRMSettings,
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
    /*{ // Atendimento Live - Módulo isolado
      path: '/comercial/atendimento-live',
      component: AtendimentoLive,
      requiresAuth: true
    },*/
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
      path: '/comercial/pdf-designer/:id',
      component: lazy(() => import('@/core/modules/pdf-designer/components/PDFTemplateDesigner').then(module => ({ default: module.PDFTemplateDesigner }))),
      requiresAuth: true
    },
    {
      // Página exclusiva Barão dos Móveis (consulta + cadastro de clientes).
      // A própria página faz o guard por nicho (MOVEIS) — não impacta Madeiras.
      path: '/comercial/clientes',
      component: ClientesMoveisPage,
      requiresAuth: true
    }
  ],

  featureFlag: 'core.crm',

  menu: comercialMenuConfig,
  settings: comercialSettingsConfig,
  order: 2,
  enabled: true
};

export default comercialModuleConfig;

