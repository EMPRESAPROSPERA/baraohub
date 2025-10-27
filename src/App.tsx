import { Suspense, lazy, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import ProtectedRoute from "./components/ProtectedRoute";
import { QueryCacheProvider } from "./contexts/QueryCacheContext";

// 🎯 SISTEMA CORE - Integração Modular
import { initializeApp } from "@/core/systems/bootstrap";
import { ModularLayout } from "@/core/ui";
import { AuthProvider } from "@/core/systems/auth";
import { useDynamicRoutes } from "@/core/systems/routing/DynamicRoutes";
import { ActiveInstanceProvider } from "@/integrations/evolution";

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
const Index = lazy(() => import("./pages/Index.tsx"));
const Auth = lazy(() => import("./pages/Auth.tsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.tsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.tsx"));
const Marketing = lazy(() => import("./pages/Marketing.tsx"));
const Comercial = lazy(() => import("./pages/ComercialNew.tsx"));
const ConfiguracoesComercial = lazy(() => import("./pages/ConfiguracoesComercial.tsx"));
const Financeiro = lazy(() => import("./pages/Financeiro.tsx"));
const Estoque = lazy(() => import("./pages/Estoque.tsx"));
const Producao = lazy(() => import("./pages/Producao.tsx"));
const Fornecedores = lazy(() => import("./pages/Fornecedores.tsx"));
const RH = lazy(() => import("./pages/RH.tsx"));
const Logistica = lazy(() => import("./pages/Logistica.tsx"));
const Relatorios = lazy(() => import("./pages/Relatorios.tsx"));
const GestaoInterna = lazy(() => import("./pages/GestaoInterna.tsx"));
const Configuracoes = lazy(() => import("./pages/Configuracoes.tsx"));
const Precificacao = lazy(() => import("./pages/Precificacao.tsx"));
const PrecificacaoMoveis = lazy(() => import("./pages/PrecificacaoMoveis.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));

// 🎯 Módulos do Core - Comercial
const CRMPage = lazy(() => import("./modules/comercial/crm/pages/CRMPage"));
const AtendimentoLive = lazy(() => import("./modules/comercial/atendimento/pages/AtendimentoLive"));
const VendasPage = lazy(() => import("./modules/comercial/vendas/pages/Vendas"));
const DisparoPage = lazy(() => import("./modules/comercial/disparo/pages/Disparo"));
const IndicadoresPage = lazy(() => import("./modules/comercial/indicadores/pages/Indicadores"));

// 🎯 Módulos Core - Documentação
const WikiHomePage = lazy(() => import("./core/modules/documentation/pages/WikiHomePage").then(m => ({ default: m.WikiHomePage })));
const WikiDocumentPage = lazy(() => import("./core/modules/documentation/pages/WikiDocumentPage").then(m => ({ default: m.WikiDocumentPage })));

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

// Optimized QueryClient configuration for better performance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes - data stays fresh
      gcTime: 10 * 60 * 1000, // 10 minutes - cache time
      refetchOnWindowFocus: false, // Don't refetch on window focus
      refetchOnReconnect: false, // Don't refetch on reconnect
      retry: 1, // Retry failed requests only once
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

    // Garantir que sempre haja um data-company baseado na seleção do usuário
    // Respeitar a empresa selecionada no localStorage
    const ensureCompanyTheme = () => {
      const root = document.documentElement;
      const selectedCompany = localStorage.getItem('selected_company');
      const currentCompany = root.getAttribute('data-company');
      
      // Se tem empresa selecionada no localStorage e não está aplicada, aplicar
      if (selectedCompany && currentCompany !== selectedCompany) {
        root.setAttribute('data-company', selectedCompany);
      } 
      // Se não tem nada definido, usar MOVEIS como fallback
      else if (!currentCompany && !selectedCompany) {
        root.setAttribute('data-company', 'MOVEIS');
      }
    };

    ensureCompanyTheme();
    // Verificar novamente após 1 segundo (para garantir consistência)
    const timer = setTimeout(ensureCompanyTheme, 1000);
    
    return () => clearTimeout(timer);
  }, []);

  // 🎯 Carregar rotas dinâmicas dos módulos
  const dynamicRoutes = useDynamicRoutes();

  return (
    <QueryClientProvider client={queryClient}>
      <QueryCacheProvider>
        <AuthProvider>
          <ActiveInstanceProvider>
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
          </ActiveInstanceProvider>
        </AuthProvider>
      </QueryCacheProvider>
    </QueryClientProvider>
  );
};

export default App;
