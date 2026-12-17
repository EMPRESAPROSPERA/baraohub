import { type ReactNode, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Skeleton } from '@/core/ui/library/skeleton';
import { ProtectedRoute } from '@/core/systems/routing';
import { ModularLayout } from '@/core/ui';
import { TooltipProvider } from '@/core/ui/library/tooltip';
import { useDynamicRoutes } from '@/core/systems/routing/DynamicRoutes';
import { useModulesReady } from '@/core/systems/module-loader/hooks/useModulesReady';
import { ImpersonationControls } from '@/core/components/ImpersonationControls';
import { BackendHealthIndicator } from '@/core/components/BackendHealthIndicator';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { Pages, ROUTES } from './routes';
import { isMadeirasCompany } from '@/core/constants/companies';

/**
 * AppShell - Componente que define toda a estrutura de roteamento
 * Responsabilidades:
 * - Definir rotas da aplicação
 * - Gerenciar suspense/loading
 * - Aplicar proteção de rotas
 * - Estruturar layout
 */

// Loader minimalista — evita "double skeleton" no boot.
const PageLoader = () => (
  <div className="min-h-screen bg-background p-6 space-y-4">
    <Skeleton className="h-12 w-64" />
    <Skeleton className="h-[32rem] w-full max-w-md mx-auto" />
  </div>
);

const MadeirasOnlyRoute = ({ children, to }: { children?: ReactNode; to?: string }) => {
  const { data: companyData, isLoading } = useCompanyScope();

  if (isLoading) return <PageLoader />;

  if (!isMadeirasCompany(companyData?.companyCode, companyData?.companyId)) {
    return <Pages.NotFound />;
  }

  if (to) return <Navigate to={to} replace />;

  return <>{children}</>;
};

const MadeirasCommercialRoute = ({ legacy }: { legacy: ReactNode }) => {
  const { data: companyData, isLoading } = useCompanyScope();

  if (isLoading) return <PageLoader />;

  if (isMadeirasCompany(companyData?.companyCode, companyData?.companyId)) {
    return <Pages.Comercial />;
  }

  // Móveis (e qualquer outro nicho não-Madeiras): a tela legada de
  // Indicadores/CRM (estilo MP Consórcio) não pode renderizar aqui.
  // Mandar para a rota canônica de Móveis em Comercial.
  void legacy;
  return <Navigate to="/comercial/orcamentos" replace />;
};

const ADMIN_ROLES = ['superadmin', 'admin', 'admin_grupo'];
const MANAGEMENT_ROLES = [
  'superadmin',
  'admin',
  'admin_grupo',
  'manager',
  'gerente',
  'gerente_geral',
  'gerente_comercial',
  'gerente_financeiro',
  'gerente_rh',
  'gerente_operacoes',
  'gerente_logistica',
  'gerente_producao',
  'gerente_marketing',
];

export const AppShell = () => {
  // 🎯 Carregar rotas dinâmicas dos módulos
  const dynamicRoutes = useDynamicRoutes();
  // 🛡️ Gate apenas para rotas dinâmicas: rotas estáticas (incl. /home)
  // renderizam imediatamente. Evita bloqueio global do <Routes>.
  const modulesReady = useModulesReady();

  return (
    <TooltipProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Rotas protegidas (com ModularLayout do Core) */}
          {/* Catalogo Module */}
          <Route path="/produtos" element={<Navigate to={ROUTES.CATALOGO} replace />} />
          <Route path={`${ROUTES.CATALOGO}/*`} element={<ProtectedRoute><Pages.Catalogo /></ProtectedRoute>} />

          {/* Estoque Module */}
          <Route path={ROUTES.ESTOQUE} element={<ProtectedRoute><Pages.Estoque /></ProtectedRoute>} />
          <Route path={`${ROUTES.ESTOQUE}/dashboard`} element={<ProtectedRoute><Pages.Estoque /></ProtectedRoute>} />
          <Route path={`${ROUTES.ESTOQUE}/dof`} element={<ProtectedRoute><Pages.Estoque /></ProtectedRoute>} />
          <Route path={`${ROUTES.ESTOQUE}/entrada`} element={<ProtectedRoute><Pages.Estoque /></ProtectedRoute>} />
          <Route path={`${ROUTES.ESTOQUE}/saida`} element={<ProtectedRoute><Pages.Estoque /></ProtectedRoute>} />
          <Route path={`${ROUTES.ESTOQUE}/movimentacoes`} element={<ProtectedRoute><Pages.Estoque /></ProtectedRoute>} />
          <Route path={`${ROUTES.ESTOQUE}/inventario`} element={<ProtectedRoute><Pages.Estoque /></ProtectedRoute>} />
          <Route path="/estoque" element={<ProtectedRoute><MadeirasOnlyRoute to={ROUTES.ESTOQUE} /></ProtectedRoute>} />
          <Route path="/estoque/:section" element={<ProtectedRoute><MadeirasOnlyRoute><Pages.Estoque /></MadeirasOnlyRoute></ProtectedRoute>} />
          <Route path="/dof" element={<ProtectedRoute><MadeirasOnlyRoute to={`${ROUTES.ESTOQUE}/dof`} /></ProtectedRoute>} />
          <Route path="/orcamentos" element={<ProtectedRoute><MadeirasOnlyRoute to="/comercial/orcamentos/lista" /></ProtectedRoute>} />
          <Route path="/orcamentos/:section" element={<ProtectedRoute><MadeirasOnlyRoute to="/comercial/orcamentos/lista" /></ProtectedRoute>} />
          <Route path="/pedidos" element={<ProtectedRoute><MadeirasOnlyRoute to="/comercial/orcamentos/lista" /></ProtectedRoute>} />
          <Route path="/qualidade" element={<ProtectedRoute><MadeirasOnlyRoute to="/producao?tab=quality" /></ProtectedRoute>} />

          {/* Redirecionamento para compatibilidade com rotas antigas de dashboard */}
          <Route path="/dashboard" element={<Navigate to="/home" replace />} />
          <Route path={ROUTES.HOME_PAGE} element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.Home />
              </ModularLayout>
            </ProtectedRoute>
          } />

          <Route path={ROUTES.MARKETING} element={
            <ProtectedRoute allowedRoles={MANAGEMENT_ROLES}>
              <ModularLayout>
                <Pages.Marketing />
              </ModularLayout>
            </ProtectedRoute>
          } />

          {/* Rotas do módulo Comercial — wildcard único mantém o Facade montado
              entre navegações de aba (evita flashes de skeleton).
              Rotas específicas declaradas mais abaixo (CRM, vendas, indicadores,
              pdf-designer, document-editor, atendimento-live) têm prioridade pelo
              ranking do React Router v6. */}
          <Route path={ROUTES.COMERCIAL} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/indicadores`} element={
            <ProtectedRoute>
              <MadeirasCommercialRoute legacy={<Pages.IndicadoresPage />} />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/crm`} element={
            <ProtectedRoute>
              <MadeirasCommercialRoute legacy={<Pages.CRMPage />} />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/*`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />

          {/* CRM Configuracoes - Módulo isolado temporariamente */}
          <Route path={`${ROUTES.FINANCEIRO}/:tab?`} element={
            <ProtectedRoute allowedRoles={MANAGEMENT_ROLES}>
              <Pages.Financeiro />
            </ProtectedRoute>
          } />

          <Route path={ROUTES.PRODUCAO} element={
            <ProtectedRoute allowedRoles={MANAGEMENT_ROLES}>
              <Pages.Producao />
            </ProtectedRoute>
          } />
          <Route path="/producao/os/:id/print" element={
            <ProtectedRoute>
              <Pages.MoveisWorkOrderPrint />
            </ProtectedRoute>
          } />
          <Route path="/logistica/entrega/:id/print" element={
            <ProtectedRoute>
              <Pages.MoveisDeliveryOrderPrint />
            </ProtectedRoute>
          } />
          <Route path={ROUTES.FORNECEDORES} element={
            <ProtectedRoute allowedRoles={MANAGEMENT_ROLES}>
              <ModularLayout>
                <Pages.Fornecedores />
              </ModularLayout>
            </ProtectedRoute>
          } />
          {/* Ponto facial (somente Barão das Madeiras; as telas bloqueiam Móveis) */}
          <Route path={ROUTES.RH_PONTO_QUIOSQUE} element={
            <ProtectedRoute allowedRoles={MANAGEMENT_ROLES}>
              <Pages.RHPontoQuiosque />
            </ProtectedRoute>
          } />
          <Route path={ROUTES.MEU_PONTO} element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.MeuPonto />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path={ROUTES.MEUS_HOLERITES} element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.MeusHolerites />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path={ROUTES.RH} element={
            <ProtectedRoute allowedRoles={MANAGEMENT_ROLES}>
              <ModularLayout>
                <Pages.RH />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path={ROUTES.LOGISTICA} element={
            <ProtectedRoute allowedRoles={MANAGEMENT_ROLES}>
              <ModularLayout>
                <Pages.Logistica />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path={ROUTES.RELATORIOS} element={
            <ProtectedRoute allowedRoles={MANAGEMENT_ROLES}>
              <ModularLayout>
                <Pages.Relatorios />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/relatorio" element={
            <ProtectedRoute allowedRoles={MANAGEMENT_ROLES}>
              <ModularLayout>
                <Pages.Relatorios />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/gestao-interna" element={
            <ProtectedRoute allowedRoles={MANAGEMENT_ROLES}>
              <ModularLayout>
                <Pages.GestaoInterna />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path={ROUTES.CONFIGURACOES} element={
            <ProtectedRoute>
              <Pages.Configuracoes />
            </ProtectedRoute>
          } />
          <Route path="/configuracoes/usuarios" element={
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <Pages.GlobalUsers />
            </ProtectedRoute>
          } />
          <Route path="/configuracoes/ia" element={
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <ModularLayout>
                <Pages.AIManager />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/configuracoes/integracoes" element={
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <ModularLayout>
                <Pages.DynamicSettingsPage />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/configuracoes/design" element={
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <ModularLayout className="theme-neutral">
                <Pages.ThemeSettings />
              </ModularLayout>
            </ProtectedRoute>
          } />
          {/* Precificação REMOVIDA - Módulo oculto para ambas empresas */}

          {/* 🎯 Módulos Core - Comercial */}
          <Route path="/comercial/atendimento-live" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.AtendimentoLive />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/comercial/vendas" element={
            <ProtectedRoute>
              <Navigate to="/comercial/orcamentos/lista" replace />
            </ProtectedRoute>
          } />
          <Route path="/comercial/disparo" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.DisparoPage />
              </ModularLayout>
            </ProtectedRoute>
          } />

          {/* 🎯 Editor PDF Full Screen (Sem Layout Modular) */}
          <Route path="/comercial/pdf-designer" element={
            <ProtectedRoute>
              <Pages.PDFTemplateDesignerCore />
            </ProtectedRoute>
          } />
          <Route path="/comercial/pdf-designer/:id" element={
            <ProtectedRoute>
              <Pages.PDFTemplateDesignerCore />
            </ProtectedRoute>
          } />
          <Route path="/comercial/document-editor" element={
            <ProtectedRoute>
              <Pages.SmartDocumentEditorPage />
            </ProtectedRoute>
          } />
          <Route path="/comercial/document-editor/:id" element={
            <ProtectedRoute>
              <Pages.SmartDocumentEditorPage />
            </ProtectedRoute>
          } />

          {/* 🎯 Módulos Core - Documentação (Wiki) */}
          <Route path="/configuracoes/wiki" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.WikiHomePage />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/configuracoes/wiki/:docId" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.WikiDocumentPage />
              </ModularLayout>
            </ProtectedRoute>
          } />

          {/* 🎯 Rotas Dinâmicas dos Módulos — montadas só quando o registry estiver pronto */}
          {modulesReady ? dynamicRoutes : null}

          <Route path="/qa/smoke-test/moveis" element={<ProtectedRoute><Pages.SmokeTestMoveis /></ProtectedRoute>} />
          <Route path="*" element={<Pages.NotFound />} />
        </Routes>
      </Suspense>
      <ImpersonationControls />
      <BackendHealthIndicator />
    </TooltipProvider>
  );
};
