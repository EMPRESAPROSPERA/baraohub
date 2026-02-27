import { useCallback, useEffect, useRef, useState } from 'react';
import { HybridMessageService, WhatsAppMessage } from '../services/hybridMessageService';
import { debug } from '@/core/modules/debug-control';
import { HybridCircuitBreakers } from '../services/CircuitBreaker';
import { HealthChecker } from '../services/HealthChecker';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";

export interface UseHybridMessagesReturn {
  messages: WhatsAppMessage[];
  loading: boolean;
  error: string | null;
  loadMore: () => Promise<void>;
  loadOlder: (beforeTimestamp: string) => Promise<void>; // 🆕 NOVO
  refresh: () => Promise<void>;
  sync: () => Promise<void>;
  addMessage: (message: WhatsAppMessage) => Promise<void>;
  markAsRead: (messageId: string) => Promise<void>;
  stats: {
    total: number;
    unread: number;
    withMedia: number;
    decrypted: number;
    localCount: number;
    needsSync: boolean;
  } | null;
  isOnline: boolean;
  loadingOlder: boolean; // 🆕 NOVO
  hasOlderMessages: boolean; // 🆕 NOVO
  hasMoreMessages: boolean; // 🆕 NOVO - para o botão "Carregar mais"
  loadingMore: boolean; // 🆕 NOVO - loading do botão
}

export function useHybridMessages(
  conversationId: string,
  instanceName: string,
  limit: number = 50
): UseHybridMessagesReturn {
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [stats, setStats] = useState<UseHybridMessagesReturn['stats']>(null);
  const [loadingOlder, setLoadingOlder] = useState(false); // 🆕 NOVO
  const [hasOlderMessages, setHasOlderMessages] = useState(true); // 🆕 NOVO
  const [hasMoreMessages, setHasMoreMessages] = useState(true); // 🆕 NOVO - botão carregar mais
  const [loadingMore, setLoadingMore] = useState(false); // 🆕 NOVO - loading botão
  
  const offsetRef = useRef(0);
  const hasMoreRef = useRef(true);
  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Carregar mensagens híbridas
   */
  const loadMessages = useCallback(async (reset: boolean = false) => {
    try {
      if (reset) {
        offsetRef.current = 0;
        hasMoreRef.current = true;
        setLoading(true);
        setHasMoreMessages(true);
      } else {
        setLoadingMore(true);
      }

      const currentOffset = reset ? 0 : offsetRef.current;
      
      debug.liveConversation('🔄 Carregando mensagens híbridas', {
        conversationId,
        offset: currentOffset,
        limit,
        reset
      });

      const { messages: newMessages, hasMore } = await HybridMessageService.loadHybridMessages(
        conversationId,
        instanceName,
        limit,
        currentOffset
      );

      if (reset) {
        setMessages(newMessages);
      } else {
        setMessages(prev => [...prev, ...newMessages]);
      }

      // Atualizar estados de paginação
      hasMoreRef.current = hasMore;
      setHasMoreMessages(hasMore);
      offsetRef.current = currentOffset + newMessages.length;
      setError(null);

      debug.liveConversation('✅ Mensagens híbridas carregadas', {
        count: newMessages.length,
        total: reset ? newMessages.length : messages.length + newMessages.length,
        hasMore,
        newOffset: offsetRef.current
      });

    } catch (err: unknown) {
      debug.liveConversation('❌ Erro ao carregar mensagens híbridas', err);
      setError(err.message || 'Erro ao carregar mensagens');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [conversationId, instanceName, limit, messages.length]);

  /**
   * Carregar mais mensagens
   */
  const loadMore = useCallback(async () => {
    if (!hasMoreRef.current || loading) return;
    await loadMessages(false);
  }, [loadMessages, loading]);

  /**
   * 🆕 Carregar mensagens anteriores usando cursor-based pagination
   */
  const loadOlder = useCallback(async (beforeTimestamp: string) => {
    if (loadingOlder || !hasOlderMessages) return;
    
    try {
      setLoadingOlder(true);
      setError(null);
      
      debug.liveConversation('🔄 Carregando mensagens anteriores', {
        conversationId,
        beforeTimestamp,
        limit
      });

      const olderMessages = await HybridMessageService.loadOlderMessages(
        conversationId,
        instanceName,
        beforeTimestamp,
        limit
      );

      if (olderMessages.length === 0) {
        setHasOlderMessages(false);
        debug.liveConversation('🛑 Sem mensagens anteriores disponíveis');
        return;
      }

      // Adicionar mensagens anteriores no início da lista
      setMessages(prev => [...olderMessages, ...prev]);
      
      // Se retornou menos que o limite, não há mais mensagens anteriores
      if (olderMessages.length < limit) {
        setHasOlderMessages(false);
      }

      debug.liveConversation('✅ Mensagens anteriores carregadas', {
        count: olderMessages.length,
        total: messages.length + olderMessages.length,
        hasMore: olderMessages.length === limit
      });

    } catch (err: unknown) {
      debug.liveConversation('❌ Erro ao carregar mensagens anteriores', err);
      setError(err.message || 'Erro ao carregar mensagens anteriores');
    } finally {
      setLoadingOlder(false);
    }
  }, [conversationId, instanceName, limit, loadingOlder, hasOlderMessages, messages.length]);

  /**
   * Atualizar mensagens
   */
  const refresh = useCallback(async () => {
    await loadMessages(true);
  }, [loadMessages]);

  /**
   * Sincronizar com Supabase
   */
  const sync = useCallback(async () => {
    try {
      setLoading(true);
      debug.liveConversation('🔄 Sincronizando mensagens', { conversationId });

      const syncedMessages = await HybridMessageService.syncMessages(conversationId, instanceName);
      
      // Atualizar mensagens locais com dados sincronizados
      setMessages(prev => {
        const messageMap = new Map(prev.map(msg => [msg.id, msg]));
        
        syncedMessages.forEach(syncedMsg => {
          const existing = messageMap.get(syncedMsg.id);
          if (existing) {
            messageMap.set(syncedMsg.id, { ...existing, ...syncedMsg });
          } else {
            messageMap.set(syncedMsg.id, syncedMsg);
          }
        });
        
        return Array.from(messageMap.values())
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      });

      debug.liveConversation('✅ Sincronização concluída', {
        syncedCount: syncedMessages.length
      });
    } catch (err: unknown) {
      debug.liveConversation('❌ Erro na sincronização', err);
      setError(err.message || 'Erro na sincronização');
    } finally {
      setLoading(false);
    }
  }, [conversationId, instanceName]);

  /**
   * Adicionar nova mensagem
   */
  const addMessage = useCallback(async (message: WhatsAppMessage) => {
    try {
      await HybridMessageService.addMessage(message);
      
      setMessages(prev => [message, ...prev]);
      
      debug.liveConversation('✅ Mensagem adicionada híbridamente', {
        messageId: message.id,
        conversationId: message.conversation_id
      });
    } catch (err: unknown) {
      debug.liveConversation('❌ Erro ao adicionar mensagem', err);
      setError(err.message || 'Erro ao adicionar mensagem');
    }
  }, []);

  /**
   * Marcar mensagem como lida
   */
  const markAsRead = useCallback(async (messageId: string) => {
    try {
      // Atualizar localmente primeiro
      setMessages(prev => 
        prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, is_read: true, read_at: new Date().toISOString() }
            : msg
        )
      );

      // Sincronizar com Supabase
      const { error } = await supabase
        .from(TABLES.CHAT_MESSAGES)
        .update({
          is_read: true,
          read_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', messageId);

      if (error) {
        debug.liveConversation('❌ Erro ao marcar como lida no Supabase', error);
        // Reverter mudança local
        setMessages(prev => 
          prev.map(msg => 
            msg.id === messageId 
              ? { ...msg, is_read: false, read_at: null }
              : msg
          )
        );
      }

      debug.liveConversation('✅ Mensagem marcada como lida', { messageId });
    } catch (err: unknown) {
      debug.liveConversation('❌ Erro ao marcar mensagem como lida', err);
      setError(err.msg_content || 'Erro ao marcar mensagem como lida');
    }
  }, []);

  /**
   * Carregar estatísticas
   */
  const loadStats = useCallback(async () => {
    try {
      const syncStatus = await HybridMessageService.getSyncStatus(conversationId);
      
      const messageStats = {
        total: messages.length,
        unread: messages.filter(m => !m.is_read).length,
        withMedia: messages.filter(m => m.has_media).length,
        decrypted: messages.filter(m => m.is_decrypted).length,
        localCount: syncStatus.localCount,
        needsSync: syncStatus.needsSync
      };
      
      setStats(messageStats);
    } catch (err: unknown) {
      debug.liveConversation('❌ Erro ao carregar estatísticas', err);
    }
  }, [conversationId, instanceName, messages]);

  /**
   * Configurar sincronização automática
   */
  const setupAutoSync = useCallback(() => {
    if (syncIntervalRef.current) {
      clearInterval(syncIntervalRef.current);
    }

    // Sincronizar a cada 30 segundos quando online
    if (isOnline) {
      syncIntervalRef.current = setInterval(() => {
        sync();
      }, 30000);
    }
  }, [isOnline, sync]);

  /**
   * Gerenciar status online/offline
   */
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      debug.liveConversation('🌐 Conexão restaurada - iniciando sincronização');
      sync();
    };

    const handleOffline = () => {
      setIsOnline(false);
      debug.liveConversation('📴 Modo offline - usando cache local');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [sync]);

  /**
   * Configurar sincronização automática
   */
  useEffect(() => {
    setupAutoSync();
    
    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
      }
    };
  }, [setupAutoSync]);

  /**
   * Carregar mensagens iniciais
   */
  useEffect(() => {
    if (conversationId && instanceName) {
      loadMessages(true);
      loadStats();
    }
  }, [conversationId, instanceName, loadMessages, loadStats]);

  /**
   * Atualizar estatísticas quando mensagens mudam
   */
  useEffect(() => {
    loadStats();
  }, [messages, loadStats]);

  return {
    messages,
    loading,
    error,
    loadMore,
    loadOlder, // 🆕 NOVO
    refresh,
    sync,
    addMessage,
    markAsRead,
    stats,
    isOnline,
    loadingOlder, // 🆕 NOVO
    hasOlderMessages, // 🆕 NOVO
    hasMoreMessages, // 🆕 NOVO - para botão "Carregar mais"
    loadingMore // 🆕 NOVO - loading do botão
  };
}

/**
 * Hook para gerenciar cache local
 */
export function useLocalCache() {
  const clearCache = useCallback(async (conversationId?: string) => {
    try {
      await HybridMessageService.clearLocalCache(conversationId);
      debug.liveConversation('✅ Cache local limpo', { conversationId });
    } catch (error) {
      debug.liveConversation('❌ Erro ao limpar cache', error);
    }
  }, []);

  const getCacheSize = useCallback(async (): Promise<number> => {
    try {
      // Implementar contagem de itens no IndexedDB
      return 0; // Placeholder
    } catch (error) {
      debug.liveConversation('❌ Erro ao obter tamanho do cache', error);
      return 0;
    }
  }, []);

  return {
    clearCache,
    getCacheSize
  };
}
