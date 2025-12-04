import React from 'react';
import { useHybridMessages } from '../hooks/useHybridMessages';
import { HybridCircuitBreakers } from '../services/CircuitBreaker';
import { HealthChecker } from '../services/HealthChecker';
import { ErrorState, HealthStatus, CircuitBreakerStatus } from './StateComponents';

interface HybridStatusProps {
  conversationId: string;
  instanceName: string;
}

export function HybridStatus({ conversationId, instanceName }: HybridStatusProps) {
  const { stats, isOnline, sync } = useHybridMessages(conversationId, instanceName);

  if (!stats) return null;

  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground dark:text-muted-foreground/70">
      {/* Status de conexão */}
      <div className={`flex items-center gap-1 ${isOnline ? 'text-green-600' : 'text-red-600'}`}>
        <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`} />
        <span>{isOnline ? 'Online' : 'Offline'}</span>
      </div>

      {/* Separador */}
      <span>•</span>

      {/* Estatísticas */}
      <span>{stats.total} mensagens</span>
      {stats.unread > 0 && (
        <>
          <span>•</span>
          <span className="text-blue-600">{stats.unread} não lidas</span>
        </>
      )}

      {/* Status de sincronização */}
      {stats.needsSync && isOnline && (
        <>
          <span>•</span>
          <button
            onClick={sync}
            className="text-orange-600 hover:text-orange-700 underline"
          >
            Sincronizar
          </button>
        </>
      )}

      {/* Cache local */}
      <span>•</span>
      <span className="text-gray-400">
        {stats.localCount} em cache
      </span>
    </div>
  );
}

/**
 * Componente de indicador de performance híbrida
 */
export function HybridPerformanceIndicator({ conversationId, instanceName }: HybridStatusProps) {
  const { stats, isOnline } = useHybridMessages(conversationId, instanceName);

  if (!stats) return null;

  const cacheHitRate = stats.total > 0 ? (stats.localCount / stats.total) * 100 : 0;
  const performanceLevel = cacheHitRate > 80 ? 'excellent' : cacheHitRate > 60 ? 'good' : 'needs-improvement';

  return (
    <div className="flex items-center gap-2 text-xs">
      {/* Indicador de performance */}
      <div className="flex items-center gap-1">
        <div className={`w-2 h-2 rounded-full ${
          performanceLevel === 'excellent' ? 'bg-green-500' :
          performanceLevel === 'good' ? 'bg-yellow-500' : 'bg-red-500'
        }`} />
        <span className="text-muted-foreground dark:text-muted-foreground/80">
          Cache: {cacheHitRate.toFixed(0)}%
        </span>
      </div>

      {/* Mídias descriptografadas */}
      {stats.decrypted > 0 && (
        <>
          <span className="text-gray-400">•</span>
          <span className="text-green-600">
            {stats.decrypted} mídias prontas
          </span>
        </>
      )}

      {/* Modo offline */}
      {!isOnline && (
        <>
          <span className="text-gray-400">•</span>
          <span className="text-orange-600 font-medium">
            Modo offline
          </span>
        </>
      )}
    </div>
  );
}

/**
 * Componente de controles híbridos
 */
export function HybridControls({ conversationId, instanceName }: HybridStatusProps) {
  const { refresh, sync, isOnline } = useHybridMessages(conversationId, instanceName);

  return (
    <div className="flex items-center gap-2">
      {/* Botão de atualizar */}
      <button
        onClick={refresh}
        className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
      >
        Atualizar
      </button>

      {/* Botão de sincronizar (só quando online) */}
      {isOnline && (
        <button
          onClick={sync}
          className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
        >
          Sincronizar
        </button>
      )}

      {/* Indicador de status */}
      <div className={`px-2 py-1 text-xs rounded ${
        isOnline 
          ? 'bg-green-100 text-green-700' 
          : 'bg-red-100 text-red-700'
      }`}>
        {isOnline ? 'Online' : 'Offline'}
      </div>
    </div>
  );
}
