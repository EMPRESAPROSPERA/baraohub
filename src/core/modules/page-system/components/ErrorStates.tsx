import React from 'react';
import { AlertCircle, ArrowLeft, Database, Home, RefreshCw, Wifi } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Card, CardContent } from "@/core/ui/library/card";
import type { ErrorStateProps } from '../types';

// Re-export do tipo para componentes externos
export type { ErrorStateProps };

const errorConfigs = {
  network: {
    icon: Wifi,
    title: 'Problemas de Conex�o',
    message: 'Verifique sua conex�o com a internet e tente novamente.',
    color: 'text-orange-500'
  },
  permission: {
    icon: AlertCircle,
    title: 'Acesso Negado',
    message: 'Voc� n�o tem permiss�o para acessar este recurso.',
    color: 'text-red-500'
  },
  notfound: {
    icon: AlertCircle,
    title: 'P�gina N�o Encontrada',
    message: 'O recurso solicitado n�o foi encontrado.',
    color: 'text-gray-500'
  },
  server: {
    icon: Database,
    title: 'Erro do Servidor',
    message: 'Erro interno do servidor. Tente novamente em alguns minutos.',
    color: 'text-red-500'
  },
  timeout: {
    icon: RefreshCw,
    title: 'Tempo Limite Excedido',
    message: 'A opera��o demorou mais tempo do que o esperado.',
    color: 'text-yellow-500'
  },
  generic: {
    icon: AlertCircle,
    title: 'Algo deu errado',
    message: 'Ocorreu um erro inesperado. Tente recarregar a p�gina.',
    color: 'text-red-500'
  }
};

export const ErrorState: React.FC<ErrorStateProps> = ({
  variant = 'generic',
  title,
  message,
  onRetry,
  onGoBack,
  onGoHome,
  showActions = true,
  className = ''
}) => {
  const config = errorConfigs[variant];
  const Icon = config.icon;

  const displayTitle = title || config.title;
  const displayMessage = message || config.message;

  return (
    <div className={`flex items-center justify-center min-h-[400px] ${className}`}>
      <Card className="max-w-md w-full">
        <CardContent className="pt-6 text-center">
          <div className="flex justify-center mb-4">
            <Icon className={`h-16 w-16 ${config.color}`} />
          </div>
          
          <h2 className="text-xl font-semibold text-foreground dark:text-foreground dark:text-white mb-2">
            {displayTitle}
          </h2>
          
          <p className="text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400 mb-6">
            {displayMessage}
          </p>

          {showActions && (
            <div className="flex flex-col gap-3">
              {onRetry && (
                <Button onClick={onRetry} className="w-full">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Tentar Novamente
                </Button>
              )}
              
              <div className="flex gap-2">
                {onGoBack && (
                  <Button variant="outline" onClick={onGoBack} className="flex-1">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Voltar
                  </Button>
                )}
                
                {onGoHome && (
                  <Button variant="outline" onClick={onGoHome} className="flex-1">
                    <Home className="w-4 h-4 mr-2" />
                    In�cio
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Hook para facilitar o uso
export const useErrorState = (variant: ErrorStateProps['variant'] = 'generic') => {
  return (props?: Partial<ErrorStateProps>) => (
    <ErrorState variant={variant} {...props} />
  );
};

// Componente para wrapped em boundaries
export const ErrorBoundaryFallback: React.FC<{
  error: Error;
  onRetry?: () => void;
}> = ({ error, onRetry }) => (
  <ErrorState
    variant="generic"
    title="Erro na Aplica��o"
    message={`${error.message || 'Erro inesperado na aplica��o'}`}
    onRetry={onRetry}
    onGoHome={() => window.location.href = '/'}
  />
);

export default ErrorState;
