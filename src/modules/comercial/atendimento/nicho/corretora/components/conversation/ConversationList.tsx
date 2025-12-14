/**
 * Lista de conversas - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useEffect, useState } from 'react';
import { ConversationListItem } from './ConversationListItem';
import { ChatConversation } from '../../services/conversationService';
import { Button } from '@/core/ui/library/button';

interface ConversationListProps {
  conversations: ChatConversation[];
  emptyMessage: string;
  selectedConversationId?: string;
  onSelectConversation: (conversation: ChatConversation) => void;
  showAssumeButton?: boolean;
  onLoadMore?: () => Promise<number>;
  hasMore?: () => Promise<boolean>;
}

export const ConversationList: React.FC<ConversationListProps> = ({ 
  conversations, 
  emptyMessage,
  selectedConversationId,
  onSelectConversation,
  showAssumeButton = false,
  onLoadMore,
  hasMore
}) => {
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [showLoadMore, setShowLoadMore] = useState(false);

  // Verificar se há mais conversas para carregar
  useEffect(() => {
    const checkHasMore = async () => {
      // Se não tem função onLoadMore, não mostrar botão
      if (!onLoadMore) {
        console.log('🔍 [ConversationList] Sem função onLoadMore, ocultando botão');
        setShowLoadMore(false);
        return;
      }

      // Heurística simples: se tem 50 ou mais conversas, provavelmente há mais
      if (conversations.length >= 50) {
        console.log(`🔍 [ConversationList] Tem ${conversations.length} conversas (>= 50), verificando se há mais...`);
        
        if (hasMore) {
          try {
            const hasMoreConversations = await hasMore();
            console.log(`✅ [ConversationList] Verificação completa: há mais = ${hasMoreConversations}`);
            setShowLoadMore(hasMoreConversations);
          } catch (error) {
            console.error('❌ [ConversationList] Erro ao verificar se há mais conversas:', error);
            // Fallback: se tem 50 ou mais, mostrar botão
            setShowLoadMore(true);
          }
        } else {
          // Se não tem função hasMore, usar heurística: 50+ = mostrar botão
          console.log(`⚠️ [ConversationList] Sem função hasMore, usando heurística: ${conversations.length} >= 50`);
          setShowLoadMore(true);
        }
      } else {
        // Menos de 50 conversas, verificar se há mais
        if (hasMore) {
          try {
            const hasMoreConversations = await hasMore();
            setShowLoadMore(hasMoreConversations);
          } catch (error) {
            console.error('Erro ao verificar se há mais conversas:', error);
            setShowLoadMore(false);
          }
        } else {
          setShowLoadMore(false);
        }
      }
    };
    
    checkHasMore();
  }, [conversations.length, hasMore, onLoadMore]);

  const handleLoadMore = async () => {
    if (!onLoadMore || isLoadingMore) return;

    setIsLoadingMore(true);
    try {
      await onLoadMore();
      
      // Verificar se ainda há mais conversas
      if (hasMore) {
        const hasMoreConversations = await hasMore();
        setShowLoadMore(hasMoreConversations);
      } else {
        setShowLoadMore(false);
      }
    } catch (error) {
      console.error('Erro ao carregar mais conversas:', error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  if (conversations.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 p-4">
        <p className="text-[--color-muted-foreground] text-sm">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto">
        <div className="space-y-1 p-2">
          {conversations.map((conversation) => (
            <ConversationListItem 
              key={conversation.id} 
              conversation={conversation}
              isSelected={conversation.id === selectedConversationId}
              onSelect={() => onSelectConversation(conversation)}
              showAssumeButton={showAssumeButton}
            />
          ))}
        </div>
      </div>
      
      {/* Botão para carregar mais conversas */}
      {showLoadMore && (
        <div className="flex-shrink-0 flex justify-center py-2 px-2 border-t border-[--color-border] bg-[--color-card]">
          <Button
            variant="outline"
            size="sm"
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className="text-sm w-full max-w-[calc(100%-1rem)]"
          >
            {isLoadingMore ? 'Carregando...' : 'Carregar mais conversas'}
          </Button>
        </div>
      )}
    </div>
  );
};

