import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/core/ui/hooks/useToast';

interface RealtimeEvent {
  type: 'connection' | 'transaction.updated' | 'bank_account.updated' | 'error';
  status?: string;
  event?: string;
  data?: any;
  message?: string;
  timestamp?: string;
}

/**
 * Hook para conectar ao stream SSE de realtime do módulo Financeiro
 * Invalida React Query caches quando eventos chegam
 *
 * @param companyId - ID da empresa para filtrar eventos
 * @param enabled - Se deve estar ativo
 */
export function useFinanceRealtime(companyId: string | undefined, enabled = true) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  const MAX_RECONNECT_ATTEMPTS = 5;

  useEffect(() => {
    if (!companyId || !enabled) {
      return;
    }

    const connectRealtime = async () => {
      try {
        // Obter token e company_id da sessão Supabase
        const { data: { session } } = await (await import('@/core/lib/supabase')).supabase.auth.getSession();

        if (!session?.access_token || !companyId) {
          console.warn('[useFinanceRealtime] ⚠️ Sessão ou company_id não disponível');
          return;
        }

        // Obter API URL do environment
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';
        const streamUrl = `${apiUrl}/finance/realtime-stream?token=${session.access_token}&hub_company_id=${companyId}`;

        console.log('[useFinanceRealtime] 🔌 Conectando ao SSE com hub_company_id:', companyId);

        eventSourceRef.current = new EventSource(streamUrl, {
          withCredentials: true,
        });

        eventSourceRef.current.onopen = () => {
          console.log('[useFinanceRealtime] ✅ Conexão SSE estabelecida');
          reconnectAttempts.current = 0;
          toast({
            title: 'Realtime conectado',
            description: 'Recebendo atualizações em tempo real',
          });
        };

        eventSourceRef.current.onmessage = (event) => {
          try {
            const message: RealtimeEvent = JSON.parse(event.data);

            console.log('[useFinanceRealtime] 📨 Evento recebido:', message.type);

            switch (message.type) {
              case 'connection':
                console.log('[useFinanceRealtime] 🔗 Status:', message.status);
                break;

              case 'transaction.updated':
                console.log('[useFinanceRealtime] 💰 Transação atualizada:', message.event);
                // Invalidar cache de transações
                queryClient.invalidateQueries({ queryKey: ['transactions'] });
                queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
                break;

              case 'bank_account.updated':
                console.log('[useFinanceRealtime] 🏦 Conta bancária atualizada:', message.event);
                // Invalidar cache de contas bancárias
                queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
                break;

              case 'error':
                console.error('[useFinanceRealtime] ❌ Erro:', message.message);
                toast({
                  title: 'Erro no realtime',
                  description: message.message,
                  variant: 'destructive',
                });
                break;

              default:
                // Heartbeat message
                if (!event.data.includes('heartbeat')) {
                  console.log('[useFinanceRealtime] ? Evento desconhecido:', message);
                }
            }
          } catch (error) {
            if (event.data !== ': heartbeat') {
              console.error('[useFinanceRealtime] Erro ao parsear evento:', error);
            }
          }
        };

        eventSourceRef.current.onerror = (error) => {
          console.error('[useFinanceRealtime] ❌ Erro SSE:', error);

          // Fechar conexão
          if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
          }

          // Tentar reconectar com backoff exponencial
          if (reconnectAttempts.current < MAX_RECONNECT_ATTEMPTS) {
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
            console.log(
              `[useFinanceRealtime] 🔄 Tentando reconectar em ${delay}ms (tentativa ${reconnectAttempts.current + 1})`,
            );
            reconnectAttempts.current++;

            reconnectTimeoutRef.current = setTimeout(() => {
              connectRealtime();
            }, delay);
          } else {
            console.error('[useFinanceRealtime] ⚠️ Máximo de tentativas de reconexão atingido');
            toast({
              title: 'Realtime desconectado',
              description: 'Não foi possível reconectar. Por favor, recarregue a página.',
              variant: 'destructive',
            });
          }
        };
      } catch (error) {
        console.error('[useFinanceRealtime] Erro ao conectar:', error);
      }
    };

    connectRealtime();

    // Cleanup
    return () => {
      console.log('[useFinanceRealtime] 🛑 Desconectando SSE');
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [companyId, enabled, queryClient, toast]);

  return {
    isConnected: eventSourceRef.current?.readyState === EventSource.OPEN,
  };
}
