import { lazy } from 'react';

/**
 * Constantes de rotas da aplicação
 */
export const ROUTES = {
  HOME: '/',
  HOME_PAGE: '/home',
  MARKETING: '/marketing',
  COMERCIAL: '/comercial',
  FINANCEIRO: '/financeiro',
  ESTOQUE: '/produtos/estoque',
  CATALOGO: '/produtos/catalogo',
  PRODUCAO: '/producao',
  FORNECEDORES: '/fornecedores',
  RH: '/rh',
  RH_PONTO_QUIOSQUE: '/rh/ponto-quiosque',
  MEU_PONTO: '/meu-ponto',
  MEUS_HOLERITES: '/meus-holerites',
  LOGISTICA: '/logistica',
  RELATORIOS: '/relatorios',
  CONFIGURACOES: '/configuracoes',
  
} as const;

/**
 * Lazy load pages para melhor performance
 */
export const Pages = {
  Index: lazy(() => import("@/core/pages/Index.tsx")),
  Auth: lazy(() => import("@/core/pages/Auth.tsx")),
  ResetPassword: lazy(() => import("@/core/pages/ResetPassword.tsx")),
  Home: lazy(() => import("@/modules/plataforma/home/_base/pages/Home.tsx")),
  Marketing: lazy(() => import("@/modules/marketing").then(m => ({ default: m.MarketingModule }))),
  Comercial: lazy(() => import("@/modules/comercial/CommercialModuleFacade.tsx")),
  ComercialSettings: lazy(() => import("@/modules/comercial/home/pages/ComercialSettings.tsx").then(m => ({ default: m.ComercialSettings }))),
  Financeiro: lazy(() => import("@/modules/financeiro/contas/pages/Financeiro.tsx")),
  Catalogo: lazy(() => import("@/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx")),
  Estoque: lazy(() => import("@/modules/operacional/estoque/nicho/madereira/pages/Estoque.tsx")),
  Producao: lazy(() => import("@/modules/operacional/producao/nicho/madereira/pages/Producao.tsx")),
  MoveisWorkOrderPrint: lazy(() => import("@/modules/operacional/producao/nicho/moveis/pages/MoveisWorkOrderPrint.tsx")),
  MoveisDeliveryOrderPrint: lazy(() => import("@/modules/operacional/logistica/nicho/moveis/pages/MoveisDeliveryOrderPrint.tsx")),
  Fornecedores: lazy(() => import("@/modules/operacional/fornecedores/nicho/madereira/pages/Fornecedores.tsx")),
  RH: lazy(() => import("@/modules/gestao/rh/nicho/madereira/pages/RH.tsx")),
  RHPontoQuiosque: lazy(() => import("@/modules/gestao/rh/nicho/madereira/pages/PontoQuiosque.tsx")),
  MeuPonto: lazy(() => import("@/modules/gestao/rh/nicho/madereira/pages/MeuPonto.tsx")),
  MeusHolerites: lazy(() => import("@/modules/gestao/rh/nicho/madereira/pages/MeusHolerites.tsx")),
  Logistica: lazy(() => import("@/modules/operacional/logistica/nicho/madereira/pages/Logistica.tsx")),
  Relatorios: lazy(() => import("@/modules/plataforma/sistema/_base/relatorios/pages/Relatorios.tsx")),
  GestaoInterna: lazy(() => import("@/modules/gestao/direcionamento").then(m => ({ default: m.GestaoInternaModule }))),
  Configuracoes: lazy(() => import("@/modules/plataforma/configuracoes/_base/pages/Configuracoes.tsx")),
  GlobalUsers: lazy(() => import("@/modules/plataforma/configuracoes/usuarios/pages/GlobalUsers.tsx")),
  AIManager: lazy(() => import("@/modules/plataforma/configuracoes/ia/pages/AIManager.tsx")),
  DynamicSettingsPage: lazy(() => import("@/core/modules/settings-system/pages/DynamicSettingsPage").then(m => ({ default: m.DynamicSettingsPage }))),
  // Precificacao: lazy(() => import("@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/pages/Precificacao.tsx")), // REMOVIDO - Módulo oculto
  
  NotFound: lazy(() => import("@/core/systems/routing/pages/NotFound.tsx")),

  // 🎯 Módulos do Core - Comercial
  CRMPage: lazy(() => import("@/modules/comercial/crm").then(m => ({ default: m.CRMModule }))),
  AtendimentoLive: lazy(() => import("@/modules/plataforma/atendimento/_base/pages/AtendimentoLive")),
  VendasPage: lazy(() => import("@/modules/comercial/vendas/nicho/madereira/pages/Vendas")),
  DisparoPage: lazy(() => import("@/modules/comercial/disparo/_base/pages/Disparo")),
  IndicadoresPage: lazy(() => import("@/modules/gestao/indicadores").then(m => ({ default: m.IndicadoresModule }))),

  // 🎯 Módulos Core - Documentação
  WikiHomePage: lazy(() => import("@/core/modules/documentation/pages/WikiHomePage")),
  WikiDocumentPage: lazy(() => import("@/core/modules/documentation/pages/WikiDocumentPage")),
  PDFTemplateDesignerCore: lazy(() => import("@/core/modules/pdf-designer/components/PDFTemplateDesigner").then(m => ({ default: m.PDFTemplateDesigner }))),
  SmartDocumentEditorPage: lazy(() => import("@/core/modules/document-editor/SmartDocumentEditor").then(m => ({ default: m.SmartDocumentEditor }))),
  ThemeSettings: lazy(() => import("@/core/pages/admin/ThemeSettings")),
  SmokeTestMoveis: lazy(() => import("@/modules/comercial/vendas/nicho/moveis/pages/SmokeTestDashboard.tsx")),
};

export type PageKey = keyof typeof Pages;
