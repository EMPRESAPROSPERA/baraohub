import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import type { ConversationSelection } from '../../../../../whatsapp-live/types/index';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import { ConversationItem } from '../ConversationItem';
import { Button } from '@/core/ui/library/button';

interface LiveConversation {
  id?: string;
  lid?: string;
  remoteJid?: string;
  name?: string;
  lastMessage?: string;
  lastMessageTime?: Date;
  unreadCount?: number;
  tags?: string[];
  status?: string;
  instanceId?: string;
  instanceName?: string;
}

export interface ConversationsListProps {
  conversations: LiveConversation[];
  selected: ConversationSelection | null;
  onSelectConversation: (selection: ConversationSelection) => void;
  instance: string;
  instanceId?: string;
  loading?: boolean;
  conversationsByIdentifier: Map<string, ChatConversation>;
  className?: string;
  onLoadMore?: () => Promise<number | void>;
  hasMore?: () => Promise<boolean>;
}

export const ConversationsList = React.memo<ConversationsListProps>(({
  conversations,
  selected,
  onSelectConversation,
  instance,
  instanceId,
  loading = false,
  conversationsByIdentifier,
  className = "",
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
        console.log(`🔍 [ConversationsList] Sem onLoadMore, ocultando botão`);
        setShowLoadMore(false);
        return;
      }

      console.log(`🔍 [ConversationsList] Verificando se há mais: conversas=${conversations.length}, hasMore=${!!hasMore}, onLoadMore=${!!onLoadMore}`);

      // Sempre verificar se há mais usando a função hasMore se disponível
      if (hasMore) {
        try {
          const hasMoreConversations = await hasMore();
          console.log(`📊 [ConversationsList] hasMore() retornou: ${hasMoreConversations}`);
          // Se hasMore retornou false mas temos 50+ conversas, mostrar botão mesmo assim
          // (pode haver mais conversas que não foram detectadas pela função)
          const shouldShow = hasMoreConversations || conversations.length >= 50;
          console.log(`📊 [ConversationsList] Decisão final: ${shouldShow} (hasMore=${hasMoreConversations}, conversas=${conversations.length})`);
          setShowLoadMore(shouldShow);
        } catch (error) {
          console.error('❌ [ConversationsList] Erro ao verificar se há mais conversas:', error);
          // Fallback: se tem muitas conversas (50+), mostrar botão para permitir tentar carregar mais
          const shouldShow = conversations.length >= 50;
          console.log(`📊 [ConversationsList] Fallback após erro: ${shouldShow} (${conversations.length} conversas, mínimo 50)`);
          setShowLoadMore(shouldShow);
        }
      } else {
        // Se não tem função hasMore, mas tem onLoadMore, usar heurística:
        // Como não temos como saber se há mais conversas, vamos ser mais permissivos:
        // - Se tem 1000+ conversas, definitivamente pode haver mais (Supabase limita a 1000 por query)
        // - Se tem 50+ conversas, provavelmente pode haver mais
        // Como temos onLoadMore, vamos mostrar o botão se há um número razoável de conversas (50+)
        // para dar ao usuário a opção de tentar carregar mais
        const shouldShow = conversations.length >= 50;
        console.log(`📊 [ConversationsList] Heurística (sem hasMore, mas com onLoadMore): ${shouldShow} (${conversations.length} conversas, mínimo 50)`);
        setShowLoadMore(shouldShow);
      }
    };
    
    checkHasMore();
  }, [conversations.length, hasMore, onLoadMore]);

  const handleLoadMore = async () => {
    if (!onLoadMore || isLoadingMore) {
      console.log('⚠️ [ConversationsList] handleLoadMore bloqueado:', { hasOnLoadMore: !!onLoadMore, isLoadingMore });
      return;
    }

    console.log('📥 [ConversationsList] Iniciando carregamento de mais conversas...');
    setIsLoadingMore(true);
    try {
      const loadedCount = await onLoadMore();
      console.log(`✅ [ConversationsList] Carregou ${loadedCount} conversas adicionais`);
      
      // Aguardar um pouco para garantir que o estado foi atualizado
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Verificar se ainda há mais conversas
      if (hasMore) {
        const hasMoreConversations = await hasMore();
        console.log(`📊 [ConversationsList] Ainda há mais conversas: ${hasMoreConversations}`);
        setShowLoadMore(hasMoreConversations);
      } else {
        console.log('⚠️ [ConversationsList] Função hasMore não disponível');
        setShowLoadMore(false);
      }
    } catch (error) {
      console.error('❌ [ConversationsList] Erro ao carregar mais conversas:', error);
      setShowLoadMore(false);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Debug: log das conversas recebidas
  React.useEffect(() => {
    console.log('🔍 [ConversationsList] Estado atual:', {
      conversationsCount: conversations.length,
      loading,
      hasOnLoadMore: !!onLoadMore,
      hasHasMore: !!hasMore,
      firstConversation: conversations[0] || null,
      allConversations: conversations.map(c => ({
        id: c.id,
        name: c.name,
        remoteJid: c.remoteJid,
        lid: c.lid
      }))
    });
    
    // Se não há conversas mas não está carregando, pode ser um problema de filtragem
    if (conversations.length === 0 && !loading) {
      console.warn('⚠️ [ConversationsList] Nenhuma conversa recebida e não está carregando!');
    }
  }, [conversations.length, loading, onLoadMore, hasMore, conversations]);

  if (loading && conversations.length === 0) {
    return (
      <div className={`conversation-list ${className}`}>
        <div className="space-y-2 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-center space-x-3 p-3">
                <div className="w-12 h-12 bg-muted rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className={`conversation-list ${className}`}>
        <div className="p-8 text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
          <p className="font-medium text-foreground">Nenhuma conversa encontrada</p>
          <p className="text-sm mt-1 text-muted-foreground">As conversas aparecerão aqui quando disponíveis</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`conversation-list ${className}`}>
      <div className="space-y-1 p-2">
        {conversations.map((conversation) => (
          <ConversationItem
            key={`conversation-${conversation.id || conversation.remoteJid || conversation.lid}`}
            conversation={conversation}
            selected={selected}
            onSelectConversation={onSelectConversation}
            instance={instance}
            instanceId={instanceId}
            conversationsByIdentifier={conversationsByIdentifier}
          />
        ))}
      </div>
      
      {/* Botão para carregar mais conversas */}
      {showLoadMore && (
        <div className="flex-shrink-0 flex justify-center py-2 px-2 border-t border-border bg-card">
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
}, (prevProps, nextProps) => {
  // Se o número de conversas mudou, deve re-renderizar
  if (prevProps.conversations.length !== nextProps.conversations.length) {
    return false;
  }
  
  // Se as conversas são diferentes, deve re-renderizar
  const conversationsEqual = prevProps.conversations.every((conv, index) => {
    const nextConv = nextProps.conversations[index];
    if (!nextConv) return false;
    return (
      conv.id === nextConv.id &&
      conv.remoteJid === nextConv.remoteJid &&
      conv.lastMessage === nextConv.lastMessage &&
      conv.unreadCount === nextConv.unreadCount &&
      conv.lastMessageTime?.getTime() === nextConv.lastMessageTime?.getTime() &&
      (Array.isArray(conv.tags) ? conv.tags.join('|') : '') === (Array.isArray(nextConv.tags) ? nextConv.tags.join('|') : '') &&
      (conv.status || '') === (nextConv.status || '')
    );
  });
  
  if (!conversationsEqual) {
    return false;
  }
  
  // Comparar outras props (não comparar funções, pois são recriadas a cada render)
  return (
    prevProps.loading === nextProps.loading &&
    prevProps.instance === nextProps.instance &&
    prevProps.instanceId === nextProps.instanceId &&
    prevProps.className === nextProps.className &&
    prevProps.selected?.jid === nextProps.selected?.jid &&
    prevProps.selected?.lid === nextProps.selected?.lid
    // Removido: prevProps.onLoadMore === nextProps.onLoadMore && prevProps.hasMore === nextProps.hasMore
    // Funções não devem ser comparadas no memo pois são recriadas a cada render
  );
});

ConversationsList.displayName = 'ConversationsList';


