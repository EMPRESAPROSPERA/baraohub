import React, { useEffect, useRef, useCallback } from 'react';
import { WhatsAppMessage } from '../services/hybridMessageService';

interface InfiniteScrollMessageListProps {
  messages: WhatsAppMessage[];
  loading: boolean;
  loadingOlder: boolean;
  hasOlderMessages: boolean;
  onLoadOlder: (beforeTimestamp: string) => Promise<void>;
  onViewMedia?: (message: WhatsAppMessage) => void;
  className?: string;
}

export function InfiniteScrollMessageList({
  messages,
  loading,
  loadingOlder,
  hasOlderMessages,
  onLoadOlder,
  onViewMedia,
  className = ""
}: InfiniteScrollMessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const isLoadingRef = useRef(false);

  /**
   * Carregar mensagens anteriores quando o sentinel do topo é visível
   */
  const handleLoadOlder = useCallback(async () => {
    if (isLoadingRef.current || !hasOlderMessages || messages.length === 0) return;
    
    isLoadingRef.current = true;
    const oldestMessage = messages[0];
    await onLoadOlder(oldestMessage.timestamp);
    isLoadingRef.current = false;
  }, [messages, hasOlderMessages, onLoadOlder]);

  /**
   * Configurar Intersection Observer para scroll infinito
   */
  useEffect(() => {
    if (!topSentinelRef.current || !containerRef.current) return;

    const observer = new IntersectionObserver(
      async (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !loadingOlder && hasOlderMessages) {
          await handleLoadOlder();
        }
      },
      {
        root: containerRef.current,
        rootMargin: '100px', // Carregar quando estiver a 100px do topo
        threshold: 0.1
      }
    );

    observer.observe(topSentinelRef.current);
    observerRef.current = observer;

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [handleLoadOlder, loadingOlder, hasOlderMessages]);

  /**
   * Manter scroll position quando novas mensagens são adicionadas no topo
   */
  useEffect(() => {
    if (!containerRef.current) return;
    
    const container = containerRef.current;
    const wasAtTop = container.scrollTop === 0;
    
    if (wasAtTop && messages.length > 0) {
      // Manter posição quando mensagens anteriores são carregadas
      const firstMessage = container.querySelector('[data-message-id]');
      if (firstMessage) {
        firstMessage.scrollIntoView({ behavior: 'instant', block: 'start' });
      }
    }
  }, [messages.length]);

  if (loading && messages.length === 0) {
    return (
      <div className={`flex items-center justify-center h-64 ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground dark:text-muted-foreground/80">Carregando mensagens...</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`flex-1 overflow-y-auto ${className}`}>
      {/* Sentinel para detectar quando chegar no topo */}
      <div ref={topSentinelRef} className="h-1" />
      
      {/* Indicador de carregamento de mensagens anteriores */}
      {loadingOlder && (
        <div className="flex justify-center py-4">
          <div className="flex items-center gap-2 text-blue-600">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            <span className="text-sm">Carregando mensagens anteriores...</span>
          </div>
        </div>
      )}

      {/* Lista de mensagens */}
      <div className="p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            data-message-id={message.id}
            className={`flex ${message.from_agent ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                message.from_agent
                  ? 'bg-blue-600 text-white'
                  : 'bg-muted/50 dark:bg-muted/30 text-gray-900'
              }`}
            >
              {/* Conteúdo da mensagem */}
              <div className="break-words">
                {message.message}
              </div>

              {/* Mídia */}
              {message.has_media && message.decrypted_url && (
                <div className="mt-2">
                  {message.media_type === 'image' && (
                    <img
                      src={message.decrypted_url}
                      alt="Mídia"
                      className="max-w-full h-auto rounded cursor-pointer"
                      onClick={() => onViewMedia?.(message)}
                      onError={(e) => {
                        console.warn('Erro ao carregar imagem:', message.decrypted_url);
                      }}
                    />
                  )}
                  {message.media_type === 'video' && (
                    <video
                      src={message.decrypted_url}
                      controls
                      className="max-w-full h-auto rounded"
                    />
                  )}
                  {message.media_type === 'audio' && (
                    <audio
                      src={message.decrypted_url}
                      controls
                      className="w-full"
                    />
                  )}
                </div>
              )}

              {/* Metadados */}
              <div className={`text-xs mt-1 ${
                message.from_agent ? 'text-blue-100' : 'text-gray-500'
              }`}>
                <div className="flex items-center gap-2">
                  <span>{new Date(message.timestamp).toLocaleTimeString()}</span>
                  
                  {/* Indicador de fonte híbrida completa */}
                  <span className={`px-1 py-0.5 rounded text-xs ${
                    message._source === 'supabase' ? 'bg-green-200 text-green-800' :
                    message._source === 'indexeddb' ? 'bg-blue-200 text-blue-800' :
                    message._source === 'hybrid' ? 'bg-purple-200 text-purple-800' :
                    'bg-muted dark:bg-muted/50 text-gray-800'
                  }`}>
                    {message._source || 'unknown'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Indicador de fim das mensagens */}
      {!hasOlderMessages && messages.length > 0 && (
        <div className="flex justify-center py-4">
          <div className="text-sm text-muted-foreground dark:text-muted-foreground/70">
            📜 Todas as mensagens foram carregadas
          </div>
        </div>
      )}
    </div>
  );
}
