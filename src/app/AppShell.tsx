import { Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Skeleton } from '@/core/ui/library/skeleton';
import { ProtectedRoute } from '@/core/systems/routing';
import { ModularLayout } from '@/core/ui';
import { TooltipProvider } from '@/core/ui/library/tooltip';
import { Toaster } from '@/core/ui/library/toaster';
import { Toaster as Sonner } from '@/core/ui/library/sonner';
import { useDynamicRoutes } from '@/core/systems/routing/DynamicRoutes';
import { ImpersonationControls } from '@/core/components/ImpersonationControls';
import { BackendHealthIndicator } from '@/core/components/BackendHealthIndicator';
import { Pages, ROUTES } from './routes';

/**
 * AppShell - Componente que define toda a estrutura de roteamento
 * Responsabilidades:
 * - Definir rotas da aplicação
 * - Gerenciar suspense/loading
 * - Aplicar proteção de rotas
 * - Estruturar layout
 */

// Loading component
const PageLoader = () => (
  <div className="min-h-screen bg-background p-6 space-y-4">
    <Skeleton className="h-12 w-64" />
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
    </div>
    <Skeleton className="h-96" />
  </div>
);

export const AppShell = () => {
  console.log('[BOOT 20] AppShell.tsx component start');

  // 🎯 Carregar rotas dinâmicas dos módulos
  const dynamicRoutes = useDynamicRoutes();
  console.log('[BOOT 21] AppShell.tsx after useDynamicRoutes', {
    dynamicRoutesCount: Array.isArray(dynamicRoutes) ? dynamicRoutes.length : undefined,
  });

  return (
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Rotas públicas (sem layout) */}
          <Route path={ROUTES.HOME} element={<Pages.Index />} />
          <Route path="/auth" element={<Pages.Auth />} />
          <Route path="/auth/moveis" element={<Pages.Auth />} />
          <Route path="/auth/madeiras" element={<Pages.Auth />} />
          <Route path="/login" element={<Pages.Auth />} />
          <Route path="/reset-password" element={<Pages.ResetPassword />} />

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
            <ProtectedRoute>
              <ModularLayout>
                <Pages.Marketing />
              </ModularLayout>
            </ProtectedRoute>
          } />

          {/* Rotas do módulo Comercial com URLs específicas para cada aba */}
          <Route path={ROUTES.COMERCIAL} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/indicadores`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/atendimento`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/contatos`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/leads`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/crm`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/clientes`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/orcamentos/*`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/disparo-em-massa`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/templates-pdf`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />
          <Route path={`${ROUTES.COMERCIAL}/configuracoes`} element={
            <ProtectedRoute>
              <Pages.Comercial />
            </ProtectedRoute>
          } />

          {/* CRM Configuracoes - Módulo isolado temporariamente */}
          <Route path={`${ROUTES.FINANCEIRO}/:tab?`} element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.Financeiro />
              </ModularLayout>
            </ProtectedRoute>
          } />

          <Route path={ROUTES.PRODUCAO} element={
            <ProtectedRoute>
              <Pages.Producao />
            </ProtectedRoute>
          } />
          <Route path={ROUTES.FORNECEDORES} element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.Fornecedores />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path={ROUTES.RH} element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.RH />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path={ROUTES.LOGISTICA} element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.Logistica />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path={ROUTES.RELATORIOS} element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.Relatorios />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/gestao-interna" element={
            <ProtectedRoute>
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
            <ProtectedRoute>
              <Pages.GlobalUsers />
            </ProtectedRoute>
          } />
          <Route path="/configuracoes/ia" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.AIManager />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/configuracoes/integracoes" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.DynamicSettingsPage />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/configuracoes/design" element={
            <ProtectedRoute>
              <ModularLayout className="theme-neutral">
                <Pages.ThemeSettings />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path={ROUTES.PRECIFICACAO} element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.Precificacao />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path={ROUTES.PRECIFICACAO_MOVEIS} element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.PrecificacaoMoveis />
              </ModularLayout>
            </ProtectedRoute>
          } />

          {/* 🎯 Módulos Core - Comercial */}
          <Route path="/comercial/crm" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.CRMPage />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/comercial/atendimento-live" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.AtendimentoLive />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/comercial/vendas" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.VendasPage />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/comercial/disparo" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.DisparoPage />
              </ModularLayout>
            </ProtectedRoute>
          } />
          <Route path="/comercial/indicadores" element={
            <ProtectedRoute>
              <ModularLayout>
                <Pages.IndicadoresPage />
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

          {/* 🎯 Rotas Dinâmicas dos Módulos */}
          {dynamicRoutes}

          <Route path="*" element={<Pages.NotFound />} />
        </Routes>
      </Suspense>
      <ImpersonationControls />
      <BackendHealthIndicator />
    </TooltipProvider>
  );
};
