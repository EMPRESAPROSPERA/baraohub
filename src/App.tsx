import { Suspense, lazy, useEffect } from "react";
import { Toaster } from "@/core/ui/library/toaster";
import { Toaster as Sonner } from "@/core/ui/library/sonner";
import { TooltipProvider } from "@/core/ui/library/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/core/ui/context/ThemeProvider";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Skeleton } from "@/core/ui/library/skeleton";
import { ProtectedRoute } from "@/core/systems/routing";
import { QueryCacheProvider } from "@/core/contexts/QueryCacheContext";

// 🎯 SISTEMA CORE - Integração Modular
import { initializeApp } from "@/core/systems/bootstrap";
import { ModularLayout } from "@/core/ui";
import { AuthProvider } from "@/core/systems/auth";
import { useDynamicRoutes } from "@/core/systems/routing/DynamicRoutes";
import { ActiveInstanceProvider } from "@/integrations/evolution";
import { SidebarPreferenceProvider } from "@/core/hooks/useSidebarPreference";
import { BackendHealthPreferenceProvider } from "@/core/hooks/useBackendHealthPreference";
import { ImpersonationPreferenceProvider } from "@/core/hooks/useImpersonationPreference";
import { ThemeEngine } from "@/core/systems/theme/ThemeEngine";
import ThemeSettings from "@/core/pages/admin/ThemeSettings";
import { ImpersonationControls } from "@/core/components/ImpersonationControls";
import { BackendHealthIndicator } from "@/core/components/BackendHealthIndicator";

// Temporary constants until path aliases are properly configured
const ROUTES = {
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
  LOGISTICA: '/logistica',
  RELATORIOS: '/relatorios',
  CONFIGURACOES: '/configuracoes',
  PRECIFICACAO: '/precificacao',
  PRECIFICACAO_MOVEIS: '/precificacao-moveis',
} as const;

// Lazy load pages for better performance
const Index = lazy(() => import("@/core/pages/Index.tsx"));
const Auth = lazy(() => import("@/core/pages/Auth.tsx"));
const ResetPassword = lazy(() => import("@/core/pages/ResetPassword.tsx"));
const Home = lazy(() => import("@/modules/plataforma/home/_base/pages/Home.tsx"));
const Marketing = lazy(() => import("@/modules/comercial/marketing").then(m => ({ default: m.MarketingModule })));
const Comercial = lazy(() => import("@/modules/comercial/CommercialModuleFacade.tsx"));
const ComercialSettings = lazy(() => import("@/modules/comercial/comercial/pages/ComercialSettings.tsx").then(m => ({ default: m.ComercialSettings })));
const Financeiro = lazy(() => import("@/modules/financeiro/financeiro/pages/Financeiro.tsx"));
const Catalogo = lazy(() => import("@/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx"));
const Estoque = lazy(() => import("@/modules/operacional/estoque/nicho/madereira/pages/Estoque.tsx"));
const Producao = lazy(() => import("@/modules/operacional/producao/nicho/madereira/pages/Producao.tsx"));
const Fornecedores = lazy(() => import("@/modules/operacional/fornecedores/nicho/madereira/pages/Fornecedores.tsx"));
const RH = lazy(() => import("@/modules/gestao/rh/nicho/madereira/pages/RH.tsx"));
const Logistica = lazy(() => import("@/modules/operacional/logistica/nicho/madereira/pages/Logistica.tsx"));
const Relatorios = lazy(() => import("@/modules/plataforma/sistema/_base/relatorios/pages/Relatorios.tsx"));
const GestaoInterna = lazy(() => import("@/modules/gestao/gestao").then(m => ({ default: m.GestaoInternaModule })));
const Configuracoes = lazy(() => import("@/modules/plataforma/configuracoes/_base/pages/Configuracoes.tsx"));
const GlobalUsers = lazy(() => import("@/modules/plataforma/configuracoes/usuarios/pages/GlobalUsers.tsx"));
const AIManager = lazy(() => import("@/modules/plataforma/configuracoes/ia/pages/AIManager.tsx"));
const DynamicSettingsPage = lazy(() => import("@/core/modules/settings-system/pages/DynamicSettingsPage").then(m => ({ default: m.DynamicSettingsPage })));
const Precificacao = lazy(() => import("@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/pages/Precificacao.tsx"));
const PrecificacaoMoveis = lazy(() => import("@/modules/financeiro/precificacao/nicho/moveis/pages/PrecificacaoMoveis.tsx"));
const NotFound = lazy(() => import("@/core/systems/routing/pages/NotFound.tsx"));

// 🎯 Módulos do Core - Comercial
const CRMPage = lazy(() => import("@/modules/comercial/crm").then(m => ({ default: m.CRMModule })));
const AtendimentoLive = lazy(() => import("@/modules/plataforma/atendimento/_base/pages/AtendimentoLive"));
const VendasPage = lazy(() => import("@/modules/comercial/vendas/nicho/madereira/pages/Vendas"));
const DisparoPage = lazy(() => import("@/modules/comercial/disparo/_base/pages/Disparo"));
const IndicadoresPage = lazy(() => import("@/modules/gestao/indicadores").then(m => ({ default: m.IndicadoresModule })));

// 🎯 Módulos Core - Documentação
const WikiHomePage = lazy(() => import("@/core/modules/documentation/pages/WikiHomePage"));
const WikiDocumentPage = lazy(() => import("@/core/modules/documentation/pages/WikiDocumentPage"));
const PDFTemplateDesignerCore = lazy(() => import("@/core/modules/pdf-designer/components/PDFTemplateDesigner").then(m => ({ default: m.PDFTemplateDesigner })));
// const VisualBuilderPOC = lazy(() => import("@/pages/lab/builder-poc"));
// const VisualBuilderV1 = lazy(() => import("@/pages/lab/builder-v1"));
const SmartDocumentEditorPage = lazy(() => import("@/core/modules/document-editor/SmartDocumentEditor").then(m => ({ default: m.SmartDocumentEditor })));
// const DiviTest = lazy(() => import("@/pages/lab/divi-test"));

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

// ✅ OTIMIZAÇÃO: QueryClient com configuração robusta e consistente
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutos - dados permanecem frescos
      gcTime: 10 * 60 * 1000, // 10 minutos - tempo de cache
      refetchOnWindowFocus: false, // Não recarregar ao focar janela
      refetchOnReconnect: false, // Não recarregar ao reconectar
      refetchOnMount: false, // Não recarregar ao montar se cache válido
      retry: 1, // Tentar novamente apenas 1 vez
      // 🔒 IMPORTANTE: Cache vinculado à empresa ativa via queryKey
      // Todas as queries devem incluir companyId na key para isolamento
    },
  },
});

const App = () => {
  // 🚀 Inicializar Sistema Core
  useEffect(() => {
    initializeApp({
      debug: import.meta.env.DEV, // Debug apenas em desenvolvimento
      autoDiscovery: true, // Auto-descoberta de módulos
      onInitialized: () => {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('✅ Barão Hub inicializado com Sistema Core');
        }
      }
    });
  }, []);

  // 🔄 Listener global para mudanças de empresa - invalida cache
  useEffect(() => {
    const handleCompanyChange = (event: CustomEvent) => {
      console.log('[App] 🔄 Empresa mudou, invalidando cache do React Query...');
      // Invalidar TODO o cache para forçar recarregamento com nova empresa
      queryClient.invalidateQueries();
    };
    
    window.addEventListener('companyChanged', handleCompanyChange as EventListener);
    
    return () => {
      window.removeEventListener('companyChanged', handleCompanyChange as EventListener);
    };
  }, []);

  // 🎯 Carregar rotas dinâmicas dos módulos
  const dynamicRoutes = useDynamicRoutes();

  return (
    <QueryClientProvider client={queryClient}>
      <QueryCacheProvider>
        <AuthProvider>
          <ActiveInstanceProvider>
            <ThemeEngine />
            <SidebarPreferenceProvider>
              <BackendHealthPreferenceProvider>
                <ImpersonationPreferenceProvider>
                  <ThemeProvider
                    defaultTheme="system"
                    storageKey="vite-ui-theme"
                  >
                    <TooltipProvider>
                      <Toaster />
                      <Sonner />
                      <BrowserRouter
                        future={{
                          v7_startTransition: true,
                          v7_relativeSplatPath: true,
                        }}
                      >
                        <Suspense fallback={<PageLoader />}>
                          <Routes>
                            {/* Rotas públicas (sem layout) */}
                            <Route path={ROUTES.HOME} element={<Index />} />
                            <Route path="/auth" element={<Auth />} />
                            <Route path="/auth/moveis" element={<Auth />} />
                            <Route path="/auth/madeiras" element={<Auth />} />
                            <Route path="/login" element={<Auth />} />
                            <Route path="/reset-password" element={<ResetPassword />} />
                            
                            {/* Rotas protegidas (com ModularLayout do Core) */}
                            {/* Catalogo Module */}
                            <Route path="/produtos" element={<Navigate to={ROUTES.CATALOGO} replace />} />
                            <Route path={`${ROUTES.CATALOGO}/*`} element={<ProtectedRoute><Catalogo /></ProtectedRoute>} />

                            {/* Estoque Module */}
                            <Route path={ROUTES.ESTOQUE} element={<ProtectedRoute><Estoque /></ProtectedRoute>} />
                            <Route path={`${ROUTES.ESTOQUE}/dashboard`} element={<ProtectedRoute><Estoque /></ProtectedRoute>} />
                            <Route path={`${ROUTES.ESTOQUE}/dof`} element={<ProtectedRoute><Estoque /></ProtectedRoute>} />
                            <Route path={`${ROUTES.ESTOQUE}/entrada`} element={<ProtectedRoute><Estoque /></ProtectedRoute>} />
                            <Route path={`${ROUTES.ESTOQUE}/saida`} element={<ProtectedRoute><Estoque /></ProtectedRoute>} />
                            <Route path={`${ROUTES.ESTOQUE}/movimentacoes`} element={<ProtectedRoute><Estoque /></ProtectedRoute>} />
                            <Route path={`${ROUTES.ESTOQUE}/inventario`} element={<ProtectedRoute><Estoque /></ProtectedRoute>} />
                            {/* Redirecionamento para compatibilidade com rotas antigas de dashboard */}
                            <Route path="/dashboard" element={<Navigate to="/home" replace />} />
                            <Route path={ROUTES.HOME_PAGE} element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <Home />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            {/* Redirecionamento para compatibilidade com rotas antigas de dashboard */}
                            <Route path="/dashboard" element={<Navigate to="/home" replace />} />
                            <Route path={ROUTES.MARKETING} element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <Marketing />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            {/* Rotas do módulo Comercial com URLs específicas para cada aba */}
                            <Route path={ROUTES.COMERCIAL} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            <Route path={`${ROUTES.COMERCIAL}/indicadores`} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            <Route path={`${ROUTES.COMERCIAL}/atendimento`} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            <Route path={`${ROUTES.COMERCIAL}/contatos`} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            <Route path={`${ROUTES.COMERCIAL}/leads`} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            <Route path={`${ROUTES.COMERCIAL}/crm`} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            <Route path={`${ROUTES.COMERCIAL}/clientes`} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            <Route path={`${ROUTES.COMERCIAL}/orcamentos/*`} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            <Route path={`${ROUTES.COMERCIAL}/disparo-em-massa`} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            <Route path={`${ROUTES.COMERCIAL}/templates-pdf`} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            <Route path={`${ROUTES.COMERCIAL}/configuracoes`} element={
                              <ProtectedRoute>
                                  <Comercial />
                              </ProtectedRoute>
                            } />
                            {/* CRM Configuracoes - Módulo isolado temporariamente */}
                            <Route path={ROUTES.FINANCEIRO} element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <Financeiro />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />

                            <Route path={ROUTES.PRODUCAO} element={
                              <ProtectedRoute>
                                  <Producao />
                              </ProtectedRoute>
                            } />
                            <Route path={ROUTES.FORNECEDORES} element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <Fornecedores />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path={ROUTES.RH} element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <RH />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path={ROUTES.LOGISTICA} element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <Logistica />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path={ROUTES.RELATORIOS} element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <Relatorios />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path="/gestao-interna" element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <GestaoInterna />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path={ROUTES.CONFIGURACOES} element={
                              <ProtectedRoute>
                                <Configuracoes />
                              </ProtectedRoute>
                            } />
                            <Route path="/configuracoes/usuarios" element={
                              <ProtectedRoute>
                                <GlobalUsers />
                              </ProtectedRoute>
                            } />
                            <Route path="/configuracoes/ia" element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <AIManager />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path="/configuracoes/integracoes" element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <DynamicSettingsPage />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path="/configuracoes/design" element={
                              <ProtectedRoute>
                                <ModularLayout className="theme-neutral">
                                  <ThemeSettings />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path={ROUTES.PRECIFICACAO} element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <Precificacao />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path={ROUTES.PRECIFICACAO_MOVEIS} element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <PrecificacaoMoveis />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            
                            {/* 🎯 Módulos Core - Comercial */}
                            <Route path="/comercial/crm" element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <CRMPage />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path="/comercial/atendimento-live" element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <AtendimentoLive />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path="/comercial/vendas" element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <VendasPage />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path="/comercial/disparo" element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <DisparoPage />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path="/comercial/indicadores" element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <IndicadoresPage />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            
                            {/* 🎯 Editor PDF Full Screen (Sem Layout Modular) */}
                            <Route path="/comercial/pdf-designer" element={
                                <ProtectedRoute>
                                  <PDFTemplateDesignerCore />
                                </ProtectedRoute>
                            } />
                            <Route path="/comercial/pdf-designer/:id" element={
                                <ProtectedRoute>
                                  <PDFTemplateDesignerCore />
                                </ProtectedRoute>
                            } />
                            <Route path="/comercial/document-editor" element={
                                <ProtectedRoute>
                                  <SmartDocumentEditorPage />
                                </ProtectedRoute>
                            } />
                            <Route path="/comercial/document-editor/:id" element={
                                <ProtectedRoute>
                                  <SmartDocumentEditorPage />
                                </ProtectedRoute>
                            } />
                            
                            {/* 🎯 Módulos Core - Documentação (Wiki) */}
                            <Route path="/configuracoes/wiki" element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <WikiHomePage />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            <Route path="/configuracoes/wiki/:docId" element={
                              <ProtectedRoute>
                                <ModularLayout>
                                  <WikiDocumentPage />
                                </ModularLayout>
                              </ProtectedRoute>
                            } />
                            
                            {/* 🎯 Lab / POC Routes */}
                            {/* <Route path="/lab/builder-poc" element={<VisualBuilderPOC />} /> */}
                            {/* <Route path="/lab/builder-v1" element={<VisualBuilderV1 />} /> */}
                            {/* <Route path="/lab/divi-test" element={<DiviTest />} /> */}

                            {/* 🎯 Rotas Dinâmicas dos Módulos */}
                            {dynamicRoutes}
                            
                            <Route path="*" element={<NotFound />} />
                          </Routes>
                        </Suspense>
                      </BrowserRouter>
                      <ImpersonationControls />
                      <BackendHealthIndicator />
                    </TooltipProvider>
                  </ThemeProvider>
                </ImpersonationPreferenceProvider>
              </BackendHealthPreferenceProvider>
            </SidebarPreferenceProvider>
          </ActiveInstanceProvider>
        </AuthProvider>
      </QueryCacheProvider>
    </QueryClientProvider>
  );
};

export default App;

