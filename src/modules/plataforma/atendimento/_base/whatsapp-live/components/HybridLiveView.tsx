import React, { useEffect } from 'react';
import { useHybridMessages } from '../hooks/useHybridMessages';
import { HybridStatus, HybridPerformanceIndicator, HybridControls } from './HybridStatus';
import { WhatsAppMessage } from '../services/hybridMessageService';
import { InfiniteScrollMessageList } from './InfiniteScrollMessageList';

interface HybridLiveViewProps {
  conversationId: string;
  instanceName: string;
}

export function HybridLiveView({ conversationId, instanceName }: HybridLiveViewProps) {
  const {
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
    hasOlderMessages // 🆕 NOVO
  } = useHybridMessages(conversationId, instanceName);

  // Simular recebimento de nova mensagem via WebSocket
  useEffect(() => {
    const handleNewMessage = (event: CustomEvent<WhatsAppMessage>) => {
      const newMessage = event.detail;
      addMessage(newMessage);
    };

    window.addEventListener('new-whatsapp-message', handleNewMessage as EventListener);
    
    return () => {
      window.removeEventListener('new-whatsapp-message', handleNewMessage as EventListener);
    };
  }, [addMessage]);

  if (loading && messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground dark:text-muted-foreground/80">Carregando mensagens...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center gap-2 text-red-800">
          <span>❌</span>
          <span className="font-medium">Erro ao carregar mensagens</span>
        </div>
        <p className="text-red-600 text-sm mt-1">{error}</p>
        <button
          onClick={refresh}
          className="mt-3 px-4 py-2 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header com controles híbridos */}
      <div className="border-b border-border/60 dark:border-border/40 p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold text-foreground dark:text-foreground">
            Conversa Híbrida
          </h2>
          <HybridControls conversationId={conversationId} instanceName={instanceName} />
        </div>
        
        {/* Status híbrido */}
        <HybridStatus conversationId={conversationId} instanceName={instanceName} />
        
        {/* Indicador de performance */}
        <div className="mt-2">
          <HybridPerformanceIndicator conversationId={conversationId} instanceName={instanceName} />
        </div>
      </div>

      {/* Lista de mensagens com scroll infinito */}
      <InfiniteScrollMessageList
        messages={messages}
        loading={loading}
        loadingOlder={loadingOlder}
        hasOlderMessages={hasOlderMessages}
        onLoadOlder={loadOlder}
        className="flex-1"
      />

      {/* Footer com estatísticas */}
      {stats && (
        <div className="border-t border-border/60 dark:border-border/40 p-4 bg-muted/30 dark:bg-muted/20">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="text-center">
              <div className="font-semibold text-foreground dark:text-foreground">{stats.total}</div>
              <div className="text-muted-foreground dark:text-muted-foreground/80">Total</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-blue-600">{stats.unread}</div>
              <div className="text-muted-foreground dark:text-muted-foreground/80">Não lidas</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-green-600">{stats.decrypted}</div>
              <div className="text-muted-foreground dark:text-muted-foreground/80">Mídias prontas</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-purple-600">{stats.localCount}</div>
              <div className="text-muted-foreground dark:text-muted-foreground/80">Em cache</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Hook para simular recebimento de mensagens
 */
export function useMessageSimulator(conversationId: string, instanceName: string) {
  const { addMessage } = useHybridMessages(conversationId, instanceName);

  const simulateMessage = (content: string, fromAgent: boolean = false) => {
    const message: WhatsAppMessage = {
      id: `sim_${Date.now()}`,
      conversation_id: conversationId,
      message: content,
      sender_type: fromAgent ? 'agent' : 'client',
      sender_name: fromAgent ? 'Agente' : 'Cliente',
      timestamp: new Date().toISOString(),
      whatsapp_timestamp: Date.now(),
      whatsapp_message_id: `sim_${Date.now()}`,
      media_url: null,
      media_type: null,
      media_filename: null,
      media_size: null,
      has_media: false,
      media_key: null,
      decrypted_url: null,
      is_decrypted: false,
      mimetype: null,
      width: null,
      height: null,
      duration: null,
      message_type: 'text',
      attachments: null,
      from_agent: fromAgent,
      sent_via: 'whatsapp',
      is_read: false,
      is_delivered: true,
      message_status: 'received',
      contact_info: null,
      location: null,
      mentions: null,
      reactions: null,
      reply_context: null,
      crypto_metadata: null,
      _source: 'hybrid',
      _last_sync: new Date().toISOString()
    };

    addMessage(message);
  };

  return { simulateMessage };
}
