import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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
} as const;
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Marketing from "./pages/Marketing";
import Comercial from "./pages/Comercial";
import ComercialNew from "./pages/ComercialNew";
import ConfiguracoesComercial from "./pages/ConfiguracoesComercial";
import Financeiro from "./pages/Financeiro";
import Estoque from "./pages/Estoque";
import Producao from "./pages/Producao";
import Fornecedores from "./pages/Fornecedores";
import RH from "./pages/RH";
import Logistica from "./pages/Logistica";
import Relatorios from "./pages/Relatorios";
import GestaoInterna from "./pages/GestaoInterna";
import Configuracoes from "./pages/Configuracoes";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path={ROUTES.HOME} element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/login" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path={ROUTES.DASHBOARD} element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path={ROUTES.MARKETING} element={<ProtectedRoute><Marketing /></ProtectedRoute>} />
            <Route path={ROUTES.COMERCIAL} element={<ProtectedRoute><Comercial /></ProtectedRoute>} />
            <Route path="/comercial-new" element={<ProtectedRoute><ComercialNew /></ProtectedRoute>} />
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
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
