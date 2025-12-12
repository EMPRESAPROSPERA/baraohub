import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LiveMsg } from "@/modules/plataforma/atendimento/_base/whatsapp-live/types/LiveMsg";
import { subscribeLive } from "../services/liveClient";
import { clearOldMessages, getLatest, getStorageStats, putMany } from "../services/idb";
import { debug } from '@/core/modules/debug-control';

export function useLiveMessages() {
  const [items, setItems] = useState<LiveMsg[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const paused = useRef(false);
  const saveQueue = useRef<LiveMsg[]>([]);
  const saveTimer = useRef<NodeJS.Timeout | null>(null);

  // Função para salvar mensagens em lote (otimização de performance)
  const flushSaveQueue = useCallback(async () => {
    if (saveQueue.current.length === 0) return;
    
    const toSave = [...saveQueue.current];
    saveQueue.current = [];
    
    try {
      await putMany(toSave);
    } catch (error) {
      console.warn('Erro ao salvar mensagens no cache:', error);
      // Re-adicionar à fila em caso de erro
      saveQueue.current.unshift(...toSave);
    }
  }, []);

  // Inicialização do sistema (limpeza inicial + configuração de limpeza periódica)
  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        
        // Limpar mensagens antigas (mais de 7 dias) na inicialização
        try {
          await clearOldMessages(7);
          debug.liveConversation('🧹 Cache limpo: mensagens antigas removidas');
        } catch (error) {
          console.warn('Erro ao limpar mensagens antigas:', error);
        }
        
        // ✅ NOVO: Inicializar limpeza periódica automática
        const { LiveConversationService } = await import('../services/liveConversationService');
        LiveConversationService.startPeriodicCleanup();
        
        // Não carregar mensagens globais - agora só carregamos por conversa
        setItems([]);
      } catch (error) {
        console.warn('Erro na inicialização:', error);
      } finally {
        setIsLoading(false);
      }
    })();

    // Cleanup: parar limpeza periódica ao desmontar
    return () => {
      import('../services/liveConversationService').then(({ LiveConversationService }) => {
        LiveConversationService.stopPeriodicCleanup();
      });
    };
  }, []);

  // assinar realtime com status de conexão
  useEffect(() => {
    setConnectionStatus('connecting');
    
    const unsub = subscribeLive(async (msg) => {
      if (paused.current) return;
      
      // Atualizar status para conectado quando receber primeira mensagem
      setConnectionStatus('connected');
      
      setItems((cur) => {
        // Evitar duplicatas usando Map para performance
        const msgMap = new Map(cur.map(item => [item.msgId, item]));
        if (msgMap.has(msg.msgId)) {
          return cur;
        }
        
        // Adicionar nova mensagem e manter apenas os últimos 500
        return [msg, ...cur].slice(0, 500);
      });
      
      // Adicionar à fila de salvamento
      saveQueue.current.push(msg);
      
      // Agendar salvamento em lote
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
      saveTimer.current = setTimeout(flushSaveQueue, 1000); // Salvar a cada 1 segundo
    });
    
    // Definir timeout para detectar desconexão
    const connectionTimeout = setTimeout(() => {
      if (connectionStatus === 'connecting') {
        setConnectionStatus('disconnected');
      }
    }, 5000);
    
    return () => {
      unsub();
      clearTimeout(connectionTimeout);
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        flushSaveQueue(); // Salvar mensagens pendentes antes de limpar
      }
    };
  }, [flushSaveQueue, connectionStatus]);

  const replaceAll = useCallback((arr: LiveMsg[]) => {
    setItems(arr);
  }, []);

  // Função para obter estatísticas de armazenamento
  const getStorageInfo = useCallback(async () => {
    try {
      return await getStorageStats();
    } catch (error) {
      console.warn('Erro ao obter estatísticas de armazenamento:', error);
      return { messageCount: 0, estimatedSizeMB: 0 };
    }
  }, []);

  // Função para limpar mensagens antigas manualmente
  const cleanOldMessages = useCallback(async (daysToKeep = 7) => {
    try {
      await clearOldMessages(daysToKeep);
      // Recarregar mensagens após limpeza
      const cached = await getLatest(200);
      setItems(cached as LiveMsg[]);
    } catch (error) {
      console.warn('Erro ao limpar mensagens antigas:', error);
    }
  }, []);

  // Estatísticas memoizadas para performance
  const stats = useMemo(() => {
    const today = new Date().toDateString();
    const todayMessages = items.filter(item => 
      new Date(item.waTs).toDateString() === today
    );
    
    return {
      total: items.length,
      today: todayMessages.length,
      unread: items.filter(item => item.direction === 'in').length,
      instances: [...new Set(items.map(item => item.instance))].length
    };
  }, [items]);

  return {
    items,
    isLoading,
    connectionStatus,
    stats,
    pause: () => { paused.current = true; },
    resume: () => { paused.current = false; },
    replaceAll,
    isPaused: paused.current,
    getStorageInfo,
    cleanOldMessages,
  };
}
