import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import ProtectedRoute from "./components/ProtectedRoute";
import { QueryCacheProvider } from "./contexts/QueryCacheContext";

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
const Index = lazy(() => import("./pages/Index"));
const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Marketing = lazy(() => import("./pages/Marketing"));
const Comercial = lazy(() => import("./pages/ComercialNew"));
const ConfiguracoesComercial = lazy(() => import("./pages/ConfiguracoesComercial"));
const Financeiro = lazy(() => import("./pages/Financeiro"));
const Estoque = lazy(() => import("./pages/Estoque"));
const Producao = lazy(() => import("./pages/Producao"));
const Fornecedores = lazy(() => import("./pages/Fornecedores"));
const RH = lazy(() => import("./pages/RH"));
const Logistica = lazy(() => import("./pages/Logistica"));
const Relatorios = lazy(() => import("./pages/Relatorios"));
const GestaoInterna = lazy(() => import("./pages/GestaoInterna"));
const Configuracoes = lazy(() => import("./pages/Configuracoes"));
const Precificacao = lazy(() => import("./pages/Precificacao"));
const PrecificacaoMoveis = lazy(() => import("./pages/PrecificacaoMoveis"));
const NotFound = lazy(() => import("./pages/NotFound"));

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

const App = () => (
  <QueryClientProvider client={queryClient}>
    <QueryCacheProvider>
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
              <Route path={ROUTES.HOME} element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/login" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path={ROUTES.DASHBOARD} element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path={ROUTES.MARKETING} element={<ProtectedRoute><Marketing /></ProtectedRoute>} />
              <Route path={ROUTES.COMERCIAL} element={<ProtectedRoute><Comercial /></ProtectedRoute>} />
              <Route path="/comercial/configuracoes" element={<ProtectedRoute><ConfiguracoesComercial /></ProtectedRoute>} />
              <Route path={ROUTES.FINANCEIRO} element={<ProtectedRoute><Financeiro /></ProtectedRoute>} />
              <Route path={ROUTES.ESTOQUE} element={<ProtectedRoute><Estoque /></ProtectedRoute>} />
              <Route path={ROUTES.PRODUCAO} element={<ProtectedRoute><Producao /></ProtectedRoute>} />
              <Route path={ROUTES.FORNECEDORES} element={<ProtectedRoute><Fornecedores /></ProtectedRoute>} />
              <Route path={ROUTES.RH} element={<ProtectedRoute><RH /></ProtectedRoute>} />
              <Route path={ROUTES.LOGISTICA} element={<ProtectedRoute><Logistica /></ProtectedRoute>} />
              <Route path={ROUTES.RELATORIOS} element={<ProtectedRoute><Relatorios /></ProtectedRoute>} />
              <Route path="/gestao-interna" element={<ProtectedRoute><GestaoInterna /></ProtectedRoute>} />
              <Route path={ROUTES.CONFIGURACOES} element={<ProtectedRoute><Configuracoes /></ProtectedRoute>} />
              <Route path={ROUTES.PRECIFICACAO} element={<ProtectedRoute><Precificacao /></ProtectedRoute>} />
              <Route path={ROUTES.PRECIFICACAO_MOVEIS} element={<ProtectedRoute><PrecificacaoMoveis /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryCacheProvider>
  </QueryClientProvider>
);

export default App;
