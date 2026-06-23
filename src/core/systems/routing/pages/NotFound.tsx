// @ts-nocheck
import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo } from "react";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { AlertCircle, ArrowLeft, Home, Settings } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  // Sugestões de rotas baseadas no caminho tentado
  const suggestions = useMemo(() => {
    const path = location.pathname.toLowerCase();
    const routes = [];

    if (path.includes('configuracoes') || path.includes('config')) {
      routes.push(
        { label: 'Instalação do Sistema', path: '/configuracoes/instalacao' },
        { label: 'Integrações', path: '/configuracoes/integracoes' },
        { label: 'Debug e Configurações', path: '/configuracoes/debug' },
        { label: 'Permissões de Usuário', path: '/configuracoes/permissoes' },
        { label: 'Gestão de Usuários', path: '/configuracoes/usuarios' },
        { label: 'Visão Geral de Módulos', path: '/configuracoes/modules-overview' }
      );
    } else if (path.includes('comercial')) {
      routes.push(
        { label: 'CRM', path: '/comercial/crm' },
        { label: 'Atendimento Live', path: '/comercial/atendimento-live' },
        { label: 'Vendas', path: '/comercial/orcamentos/lista' }
      );
    } else {
      routes.push(
        { label: 'Dashboard', path: '/home' },
        { label: 'Configurações', path: '/configuracoes/integracoes' }
      );
    }

    return routes;
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
            <AlertCircle className="h-8 w-8 text-destructive" />
          </div>
          <CardTitle className="text-4xl font-bold">404</CardTitle>
          <CardDescription className="text-lg">
            Página não encontrada
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="text-sm text-muted-foreground">
              A rota <code className="rounded bg-background px-2 py-1 font-mono text-sm">{location.pathname}</code> não existe no sistema.
            </p>
          </div>

          {suggestions.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Você pode estar procurando por:
              </h3>
              <div className="grid gap-2">
                {suggestions.map((route, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    className="justify-start"
                    onClick={() => navigate(route.path)}
                  >
                    {route.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
            <Button
              onClick={() => navigate('/home')}
              className="flex items-center gap-2"
            >
              <Home className="h-4 w-4" />
              Ir para Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotFound;
