import React, { useEffect, useRef, useState } from 'react';
import { LiveMsg } from "@/modules/plataforma/atendimento/_base/whatsapp-live/types/LiveMsg";
import { debug } from '@/core/modules/debug-control';

interface MessageListProps {
  messages: LiveMsg[];
  loading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  loading = false,
  onLoadMore,
  hasMore = false
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [heights, setHeights] = useState<Record<string, number>>({});

  // ?? Calcular altura real da mensagem
  const calculateRealHeight = (message: LiveMsg): number => {
    const hasMedia = !!message.mediaUrl;
    const realHeight = hasMedia ? 300 : 120; // Alturas padr�o
    
    debug.media('?? Altura Debug', { 
      msgId: message.msgId?.slice(-6), 
      hasMedia, 
      realHeight, 
      type: message.messageType 
    });
    
    return realHeight;
  };

  // ?? Aplicar altura calculada
  const applyCalculatedHeight = (element: HTMLElement, height: number) => {
    element.style.height = `${height}px`;
    
    debug.media('?? Altura aplicada ao elemento', { 
      elementId: element.id || 'unknown',
      height,
      type: element.dataset.mediaType || 'unknown'
    });
  };

  // ?? Scroll para o final
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // ?? Carregar mais mensagens
  const handleLoadMore = () => {
    if (onLoadMore && !loading) {
      onLoadMore();
    }
  };

  // ?? Aplicar alturas quando mensagens mudarem
  useEffect(() => {
    const newHeights: Record<string, number> = {};
    
    messages.forEach(message => {
      if (message.msgId) {
        newHeights[message.msgId] = calculateRealHeight(message);
      }
    });
    
    setHeights(newHeights);
  }, [messages]);

  // ?? Scroll autom�tico para o final
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  if (loading && messages.length === 0) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-2 p-4">
      {/* Bot�o "Carregar mais" */}
      {hasMore && (
        <button
          onClick={handleLoadMore}
          disabled={loading}
          className="mx-auto px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
        >
          {loading ? 'Carregando...' : 'Carregar mais mensagens'}
        </button>
      )}

      {/* Lista de mensagens */}
      <div className="space-y-4">
        {messages.map((message) => (
          <div
            key={message.msgId}
            className="bg-background dark:bg-background rounded-lg p-4 shadow-sm border"
            style={{ height: heights[message.msgId] || 'auto' }}
          >
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-sm font-medium text-foreground dark:text-foreground">
                    {message.text || 'Usu�rio'}
                  </span>
                  <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                    {message.waTs ? new Date(parseInt(message.waTs) * 1000).toLocaleTimeString() : ''}
                  </span>
                </div>
                
                {/* Conte�do da mensagem */}
                <div className="text-sm text-foreground dark:text-foreground">
                  {message.text && (
                    <p>{message.text}</p>
                  )}
                  
                  {message.mediaUrl && (
                    <div className="mt-2">
                      <img 
                        src={message.mediaUrl} 
                        alt="M�dia" 
                        className="max-w-full h-auto rounded"
                        onLoad={(e) => {
                          const target = e.target as HTMLImageElement;
                          if (target && message.msgId) {
                            const newHeight = Math.max(heights[message.msgId] || 0, target.naturalHeight);
                            setHeights(prev => ({ ...prev, [message.msgId!]: newHeight }));
                          }
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Refer�ncia para scroll */}
      <div ref={messagesEndRef} />
    </div>
  );
};
