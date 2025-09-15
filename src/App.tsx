import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
// import { ROUTES } from "@lib/constants";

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
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Marketing from "./pages/Marketing";
import Comercial from "./pages/Comercial";
import Financeiro from "./pages/Financeiro";
import Estoque from "./pages/Estoque";
import Producao from "./pages/Producao";
import Fornecedores from "./pages/Fornecedores";
import RH from "./pages/RH";
import Logistica from "./pages/Logistica";
import Relatorios from "./pages/Relatorios";
import Configuracoes from "./pages/Configuracoes";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path={ROUTES.HOME} element={<Login />} />
          <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
          <Route path={ROUTES.MARKETING} element={<Marketing />} />
          <Route path={ROUTES.COMERCIAL} element={<Comercial />} />
          <Route path={ROUTES.FINANCEIRO} element={<Financeiro />} />
          <Route path={ROUTES.ESTOQUE} element={<Estoque />} />
          <Route path={ROUTES.PRODUCAO} element={<Producao />} />
          <Route path={ROUTES.FORNECEDORES} element={<Fornecedores />} />
          <Route path={ROUTES.RH} element={<RH />} />
          <Route path={ROUTES.LOGISTICA} element={<Logistica />} />
          <Route path={ROUTES.RELATORIOS} element={<Relatorios />} />
          <Route path={ROUTES.CONFIGURACOES} element={<Configuracoes />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
