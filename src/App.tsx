import { Suspense, lazy, useEffect } from "react";
import { Toaster } from "@/core/ui/library/toaster";
import { Toaster as Sonner } from "@/core/ui/library/sonner";
import { TooltipProvider } from "@/core/ui/library/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { BrowserRouter, Route, Routes } from "react-router-dom";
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

// Temporary constants until path aliases are properly configured
const ROUTES = {
  HOME: '/',
  DASHBOARD: '/dashboard', 
  MARKETING: '/marketing',
  COMERCIAL: '/comercial',
  FINANCEIRO: '/financeiro',
  ESTOQUE: '/estoque',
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
const Dashboard = lazy(() => import("@/modules/sistema/dashboard/pages/Dashboard.tsx"));
const Marketing = lazy(() => import("@/modules/marketing/pages/Marketing.tsx"));
const Comercial = lazy(() => import("@/modules/crm/comercial/pages/Comercial.tsx"));
const ConfiguracoesComercial = lazy(() => import("@/modules/crm/comercial/crm/pages/Settings.tsx"));
const Financeiro = lazy(() => import("@/modules/erp/financeiro/pages/Financeiro.tsx"));
const Estoque = lazy(() => import("@/modules/erp/estoque/pages/Estoque.tsx"));
const Producao = lazy(() => import("@/modules/erp/producao/pages/Producao.tsx"));
const Fornecedores = lazy(() => import("@/modules/erp/fornecedores/pages/Fornecedores.tsx"));
const RH = lazy(() => import("@/modules/hr/rh/pages/RH.tsx"));
const Logistica = lazy(() => import("@/modules/erp/logistica/pages/Logistica.tsx"));
const Relatorios = lazy(() => import("@/modules/sistema/relatorios/pages/Relatorios.tsx"));
const GestaoInterna = lazy(() => import("@/modules/gestao/gestao-interna/pages/GestaoInterna.tsx"));
const Configuracoes = lazy(() => import("@/modules/sistema/configuracoes/pages/Configuracoes.tsx"));
const Precificacao = lazy(() => import("@/modules/precificacao/precificacao-madeiras/pages/Precificacao.tsx"));
const PrecificacaoMoveis = lazy(() => import("@/modules/precificacao/precificacao-moveis/pages/PrecificacaoMoveis.tsx"));
const NotFound = lazy(() => import("@/core/systems/routing/pages/NotFound.tsx"));

// 🎯 Módulos do Core - Comercial
const CRMPage = lazy(() => import("@/modules/crm/comercial/crm/pages/CRMPage"));
// const AtendimentoLive = lazy(() => import("@/modules/crm/comercial/atendimento/pages/AtendimentoLive")); // Módulo isolado
const VendasPage = lazy(() => import("@/modules/crm/comercial/vendas/pages/Vendas"));
const DisparoPage = lazy(() => import("@/modules/crm/comercial/disparo/pages/Disparo"));
const IndicadoresPage = lazy(() => import("@/modules/crm/comercial/indicadores/pages/Indicadores"));

// 🎯 Módulos Core - Documentação
const WikiHomePage = lazy(() => import("@/core/modules/documentation/pages/WikiHomePage"));
const WikiDocumentPage = lazy(() => import("@/core/modules/documentation/pages/WikiDocumentPage"));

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

    // Garantir que sempre haja um data-company padrão (MOVEIS)
    // Isso evita que o tema fique quebrado quando não há empresa selecionada
    const ensureCompanyTheme = () => {
      const root = document.documentElement;
      if (!root.getAttribute('data-company')) {
        root.setAttribute('data-company', 'MOVEIS');
      }
    };

    ensureCompanyTheme();
    // Verificar novamente após 1 segundo (para garantir que outros hooks não removam)
    const timer = setTimeout(ensureCompanyTheme, 1000);
    
    return () => clearTimeout(timer);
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
          <SidebarPreferenceProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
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
                    <Route path={ROUTES.DASHBOARD} element={
                      <ProtectedRoute>
                        <ModularLayout>
                          <Dashboard />
                        </ModularLayout>
                      </ProtectedRoute>
                    } />
                    <Route path={ROUTES.MARKETING} element={
                      <ProtectedRoute>
                        <ModularLayout>
                          <Marketing />
                        </ModularLayout>
                      </ProtectedRoute>
                    } />
                    <Route path={ROUTES.COMERCIAL} element={
                      <ProtectedRoute>
                        <ModularLayout>
                          <Comercial />
                        </ModularLayout>
                      </ProtectedRoute>
                    } />
                    <Route path="/comercial/configuracoes" element={
                      <ProtectedRoute>
                        <ModularLayout>
                          <ConfiguracoesComercial />
                        </ModularLayout>
                      </ProtectedRoute>
                    } />
                    <Route path={ROUTES.FINANCEIRO} element={
                      <ProtectedRoute>
                        <ModularLayout>
                          <Financeiro />
                        </ModularLayout>
                      </ProtectedRoute>
                    } />
                    <Route path={ROUTES.ESTOQUE} element={
                      <ProtectedRoute>
                        <ModularLayout>
                          <Estoque />
                        </ModularLayout>
                      </ProtectedRoute>
                    } />
                    <Route path={ROUTES.PRODUCAO} element={
                      <ProtectedRoute>
                        <ModularLayout>
                          <Producao />
                        </ModularLayout>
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
                        <ModularLayout>
                          <Configuracoes />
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
                    {/* Atendimento Live - Módulo isolado
                    <Route path="/comercial/atendimento-live" element={
                      <ProtectedRoute>
                        <ModularLayout>
                          <AtendimentoLive />
                        </ModularLayout>
                      </ProtectedRoute>
                    } />
                    */}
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
                    
                    {/* 🎯 Rotas Dinâmicas dos Módulos */}
                    {dynamicRoutes}
                    
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </TooltipProvider>
          </ThemeProvider>
          </SidebarPreferenceProvider>
          </ActiveInstanceProvider>
        </AuthProvider>
      </QueryCacheProvider>
    </QueryClientProvider>
  );
};

export default App;
