/**
 * Lista de mensagens - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useEffect, useRef, useState } from 'react';
import { MessageBubble } from './MessageBubble';
import { ConversationMessage } from '../../services/messageService';
import { Button } from '@/core/ui/library/button';

interface MessageListProps {
  messages: ConversationMessage[];
  conversationId: string;
  onLoadMore?: () => Promise<number>;
  hasMore?: () => Promise<boolean>;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  conversationId,
  onLoadMore,
  hasMore
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesStartRef = useRef<HTMLDivElement>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [showLoadMore, setShowLoadMore] = useState(false);
  const [previousScrollHeight, setPreviousScrollHeight] = useState(0);

  // Verificar se há mais mensagens para carregar
  useEffect(() => {
    const checkHasMore = async () => {
      if (hasMore) {
        const hasMoreMessages = await hasMore();
        setShowLoadMore(hasMoreMessages);
      }
    };
    
    if (messages.length > 0) {
      checkHasMore();
    }
  }, [messages.length, hasMore]);

  // Scroll para o final quando novas mensagens chegarem (não quando carregar mais)
  useEffect(() => {
    // Só fazer scroll automático se não estivermos carregando mais mensagens
    if (!isLoadingMore && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isLoadingMore]);

  const handleLoadMore = async () => {
    if (!onLoadMore || isLoadingMore) return;

    setIsLoadingMore(true);
    
    // Salvar altura do scroll antes de carregar
    const container = messagesStartRef.current?.parentElement;
    if (container) {
      setPreviousScrollHeight(container.scrollHeight);
    }

    try {
      const loadedCount = await onLoadMore();
      
      // Se carregou mensagens, manter a posição do scroll
      if (loadedCount > 0 && container) {
        setTimeout(() => {
          const newScrollHeight = container.scrollHeight;
          const scrollDifference = newScrollHeight - previousScrollHeight;
          container.scrollTop = scrollDifference;
        }, 0);
      }

      // Verificar se ainda há mais mensagens
      if (hasMore) {
        const hasMoreMessages = await hasMore();
        setShowLoadMore(hasMoreMessages);
      } else {
        setShowLoadMore(false);
      }
    } catch (error) {
      console.error('Erro ao carregar mais mensagens:', error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full p-4">
        <p className="text-[--color-muted-foreground] text-sm">Nenhuma mensagem ainda</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 p-4 overflow-y-auto h-full">
      {/* Botão para carregar mais mensagens */}
      {showLoadMore && (
        <div ref={messagesStartRef} className="flex justify-center py-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className="text-sm"
          >
            {isLoadingMore ? 'Carregando...' : 'Carregar mais mensagens'}
          </Button>
        </div>
      )}
      
      {/* Lista de mensagens */}
      {messages.map((message) => (
        <MessageBubble key={message.sys_id} message={message} />
      ))}
      
      {/* Referência para scroll automático */}
      <div ref={messagesEndRef} />
    </div>
  );
};

