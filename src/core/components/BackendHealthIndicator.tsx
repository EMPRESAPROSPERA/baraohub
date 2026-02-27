import React, { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { cn } from '@/core/ui/utils';
import { Loader2, Wifi, WifiOff } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/core/ui/library/tooltip';
import { useBackendHealthPreference } from '@/core/hooks/useBackendHealthPreference';

export const BackendHealthIndicator: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'online' | 'offline'>('loading');
  const [lastCheck, setLastCheck] = useState<Date>(new Date());
  const { isBackendHealthVisible } = useBackendHealthPreference();

  const checkHealth = async () => {
    try {
      // Usa o endpoint de health check oficial do backend
      const response = await api.get('/health', { timeout: 5000 }); 
      
      // Valida se a resposta é JSON (se vier HTML, a URL está errada)
      const contentType = response.headers['content-type'] || '';
      if (contentType.includes('text/html')) {
        setStatus('offline');
      } else {
        setStatus('online');
      }
    } catch (error: unknown) {
      // Se for 404 (provavelmente a raiz não tem rota), mas respondeu JSON ou erro de API, está online
      if (error.response) {
        const contentType = error.response.headers['content-type'] || '';
        if (contentType.includes('text/html')) {
          setStatus('offline');
        } else {
          setStatus('online');
        }
      } else {
        setStatus('offline');
      }
    } finally {
      setLastCheck(new Date());
    }
  };

  useEffect(() => {
    if (!isBackendHealthVisible) return;
    checkHealth();
    const interval = setInterval(checkHealth, 60000); // Check every 60s to avoid overhead
    return () => clearInterval(interval);
  }, [isBackendHealthVisible]);

  if (!isBackendHealthVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 z-[9999] pointer-events-auto">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div 
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full border shadow-lg backdrop-blur-md transition-all cursor-help",
                status === 'online' && "bg-green-500/10 border-green-500/50 text-green-600 dark:text-green-400",
                status === 'offline' && "bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-400",
                status === 'loading' && "bg-muted border-border text-muted-foreground"
              )}
              onClick={checkHealth}
            >
              {status === 'loading' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {status === 'online' && <Wifi className="h-3.5 w-3.5" />}
              {status === 'offline' && <WifiOff className="h-3.5 w-3.5" />}
              
              <span className="text-[10px] font-bold uppercase tracking-wider">
                API {status === 'online' ? 'Conectada' : status === 'offline' ? 'Desconectada' : 'Verificando...'}
              </span>
              
              <div className={cn(
                "w-1.5 h-1.5 rounded-full animate-pulse",
                status === 'online' && "bg-green-500",
                status === 'offline' && "bg-red-500",
                status === 'loading' && "bg-gray-400"
              )} />
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="text-[10px]">
            <p>Última verificação: {lastCheck.toLocaleTimeString()}</p>
            <p>Clique para retestar</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
};
