/**
 * Página de Acesso Negado
 * Exibida quando usuário tenta acessar módulo sem permissão
 */

import { useLocation, useNavigate } from 'react-router-dom';
import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { ArrowLeft, Home, Mail, ShieldAlert } from 'lucide-react';

export function AccessDenied() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const state = location.state as { moduleId?: string; from?: string } | undefined;
  const moduleId = state?.moduleId;
  const fromPath = state?.from;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/20 p-4">
      <Card className="max-w-2xl w-full p-8 md:p-12 shadow-2xl">
        <div className="text-center space-y-6">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-red-500/20 rounded-full blur-xl animate-pulse" />
              <div className="relative h-24 w-24 rounded-full bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg">
                <ShieldAlert className="w-12 h-12 text-white" />
              </div>
            </div>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-red-600 to-red-500 bg-clip-text text-transparent">
              Acesso Negado
            </h1>
            <p className="text-lg text-muted-foreground">
              Você não tem permissão para acessar este recurso
            </p>
          </div>

          {/* Details */}
          <div className="bg-muted/50 rounded-lg p-6 space-y-3 text-left">
            <div className="flex items-start gap-3">
              <div className="h-5 w-5 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mt-0.5 flex-shrink-0">
                <div className="h-2 w-2 rounded-full bg-red-500" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm">Motivo</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Seu nível de acesso não permite visualizar esta página.
                  {moduleId && (
                    <span className="block mt-1">
                      Módulo: <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded">{moduleId}</span>
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="h-5 w-5 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mt-0.5 flex-shrink-0">
                <div className="h-2 w-2 rounded-full bg-blue-500" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm">O que fazer?</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Entre em contato com o administrador do sistema para solicitar acesso.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              onClick={() => navigate('/')}
              className="flex-1 gap-2"
              size="lg"
            >
              <Home className="w-4 h-4" />
              Ir para Dashboard
            </Button>
            
            {fromPath && fromPath !== '/sem-permissao' && (
              <Button
                onClick={() => navigate(-1)}
                variant="outline"
                className="flex-1 gap-2"
                size="lg"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </Button>
            )}
            
            <Button
              onClick={() => window.location.href = 'mailto:suporte@example.com'}
              variant="outline"
              className="flex-1 gap-2"
              size="lg"
            >
              <Mail className="w-4 h-4" />
              Contatar Suporte
            </Button>
          </div>

          {/* Footer */}
          <p className="text-xs text-muted-foreground pt-4 border-t">
            Se você acredita que isto é um erro, por favor contate o administrador
          </p>
        </div>
      </Card>
    </div>
  );
}

