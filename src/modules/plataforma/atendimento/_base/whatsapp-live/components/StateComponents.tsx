import React from 'react';

interface LoadingState {
  isLoading: boolean;
  isRefreshing: boolean;
  isSyncing: boolean;
  hasError: boolean;
  errorMessage?: string;
  retryCount: number;
}

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
  retryCount: number;
  maxRetries?: number;
}

export function ErrorState({ message, onRetry, retryCount, maxRetries = 3 }: ErrorStateProps) {
  const canRetry = retryCount < maxRetries;
  
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-center gap-2 text-red-800">
        <span>❌</span>
        <span className="font-medium">Erro ao carregar mensagens</span>
      </div>
      <p className="text-red-600 text-sm mt-1">{message}</p>
      
      {canRetry && (
        <button
          onClick={onRetry}
          className="mt-3 px-4 py-2 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
        >
          Tentar novamente ({retryCount}/{maxRetries})
        </button>
      )}
      
      {!canRetry && (
        <div className="mt-3 text-sm text-red-600">
          Máximo de tentativas atingido. Verifique sua conexão.
        </div>
      )}
    </div>
  );
}

interface InitialLoadingProps {
  message?: string;
}

export function InitialLoading({ message = "Carregando mensagens..." }: InitialLoadingProps) {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-muted-foreground dark:text-muted-foreground/80">{message}</p>
      </div>
    </div>
  );
}

interface RefreshIndicatorProps {
  isVisible: boolean;
}

export function RefreshIndicator({ isVisible }: RefreshIndicatorProps) {
  if (!isVisible) return null;
  
  return (
    <div className="flex items-center justify-center py-2">
      <div className="flex items-center gap-2 text-blue-600">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
        <span className="text-sm">Atualizando...</span>
      </div>
    </div>
  );
}

interface SyncIndicatorProps {
  isVisible: boolean;
  source?: string;
}

export function SyncIndicator({ isVisible, source }: SyncIndicatorProps) {
  if (!isVisible) return null;
  
  return (
    <div className="flex items-center justify-center py-2">
      <div className="flex items-center gap-2 text-green-600">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
        <span className="text-sm">
          Sincronizando{source ? ` com ${source}` : ''}...
        </span>
      </div>
    </div>
  );
}

interface CircuitBreakerStatusProps {
  status: Record<string, unknown>;
}

export function CircuitBreakerStatus({ status }: CircuitBreakerStatusProps) {
  const getStatusColor = (state: string) => {
    switch (state) {
      case 'CLOSED': return 'text-green-600';
      case 'OPEN': return 'text-red-600';
      case 'HALF_OPEN': return 'text-yellow-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (state: string) => {
    switch (state) {
      case 'CLOSED': return '✅';
      case 'OPEN': return '🔴';
      case 'HALF_OPEN': return '🟡';
      default: return '❓';
    }
  };

  return (
    <div className="bg-muted/30 dark:bg-muted/20 border border-border/60 dark:border-border/40 rounded-lg p-3">
      <h4 className="text-sm font-medium text-foreground dark:text-foreground mb-2">Status dos Circuit Breakers</h4>
      <div className="grid grid-cols-3 gap-2 text-xs">
        {Object.entries(status).map(([source, data]: [string, unknown]) => (
          <div key={source} className="flex items-center gap-1">
            <span>{getStatusIcon(data.state)}</span>
            <span className="font-medium">{source}:</span>
            <span className={getStatusColor(data.state)}>{data.state}</span>
            {data.failures > 0 && (
              <span className="text-muted-foreground dark:text-muted-foreground/70">({data.failures})</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

interface HealthStatusProps {
  evolutionAPI: boolean;
  supabase: boolean;
  indexedDB: boolean;
}

export function HealthStatus({ evolutionAPI, supabase, indexedDB }: HealthStatusProps) {
  const getHealthIcon = (healthy: boolean) => healthy ? '✅' : '❌';
  const getHealthColor = (healthy: boolean) => healthy ? 'text-green-600' : 'text-red-600';
  
  return (
    <div className="bg-muted/30 dark:bg-muted/20 border border-border/60 dark:border-border/40 rounded-lg p-3">
      <h4 className="text-sm font-medium text-foreground dark:text-foreground mb-2">Status dos Serviços</h4>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="flex items-center gap-1">
          <span>{getHealthIcon(evolutionAPI)}</span>
          <span className={getHealthColor(evolutionAPI)}>Evolution API</span>
        </div>
        <div className="flex items-center gap-1">
          <span>{getHealthIcon(supabase)}</span>
          <span className={getHealthColor(supabase)}>Supabase</span>
        </div>
        <div className="flex items-center gap-1">
          <span>{getHealthIcon(indexedDB)}</span>
          <span className={getHealthColor(indexedDB)}>IndexedDB</span>
        </div>
      </div>
    </div>
  );
}
