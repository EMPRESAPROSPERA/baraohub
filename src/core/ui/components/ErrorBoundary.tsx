import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  private static isChunkLoadError(error: Error): boolean {
    const msg = error.message || '';
    return (
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Loading chunk') ||
      msg.includes('Loading CSS chunk') ||
      // Vite pre-bundle / dev cache failures (cobre tela branca pós-restart)
      msg.includes('Failed to load url') ||
      msg.includes('Pre-transform error') ||
      msg.includes('.vite/deps') ||
      msg.includes('Importing a module script failed')
    );
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error Boundary caught an error:', error, errorInfo);

    // Auto-reload on stale chunk errors (e.g. after Vite HMR restart)
    if (ErrorBoundary.isChunkLoadError(error)) {
      const reloadKey = 'eb_chunk_reload';
      const lastReload = sessionStorage.getItem(reloadKey);
      const now = Date.now();
      // Only auto-reload once per 10 seconds to avoid infinite loops
      if (!lastReload || now - Number(lastReload) > 10_000) {
        console.warn('[ErrorBoundary] Chunk load failure detected — auto-reloading...');
        sessionStorage.setItem(reloadKey, String(now));
        window.location.reload();
        return;
      }
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="max-w-md w-full space-y-4">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Ocorreu um erro inesperado na aplicação. Tente recarregar a página ou entre em contato com o suporte se o problema persistir.
              </AlertDescription>
            </Alert>
            
            {this.state.error && (
              <details className="bg-muted p-4 rounded-md" open>
                <summary className="font-semibold text-sm cursor-pointer">
                  Detalhes do erro (clique para expandir/recolher)
                </summary>
                <pre className="text-xs overflow-auto mt-2 whitespace-pre-wrap">
                  {this.state.error.name}: {this.state.error.message}
                  {this.state.error.stack ? `\n\n${this.state.error.stack.split('\n').slice(0, 8).join('\n')}` : ''}
                </pre>
              </details>
            )}
            
            <div className="flex gap-2">
              <Button onClick={this.handleReset} variant="outline" className="flex-1">
                <RefreshCw className="h-4 w-4 mr-2" />
                Tentar Novamente
              </Button>
              <Button onClick={this.handleReload} className="flex-1">
                Recarregar Página
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}