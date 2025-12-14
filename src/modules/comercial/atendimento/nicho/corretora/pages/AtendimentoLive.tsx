/**
 * Página principal de Atendimento Live - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { useConversations } from '../hooks/useConversations';
import { ConversationList } from '../components/conversation/ConversationList';
import { MessageList } from '../components/message/MessageList';
import { useConversationMessages } from '../hooks/useConversationMessages';
import { useAssumeConversation } from '../hooks/useAssumeConversation';
import { Button } from '@/core/ui/library/button';
import { ChatConversation } from '../services/conversationService';

export const AtendimentoLive = () => {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const { data: allConversations = [], isLoading, activeConversations, queueConversations, loadMore: loadMoreConversations, hasMore: hasMoreConversations } = useConversations();
  const { data: messages = [], loadMore, hasMore } = useConversationMessages(selectedConversationId || '');
  const assumeConversation = useAssumeConversation();

  const handleSelectConversation = (conversation: ChatConversation) => {
    setSelectedConversationId(conversation.id);
  };

  const handleAssumeConversation = async (conversationId: string) => {
    await assumeConversation.mutateAsync(conversationId);
    setSelectedConversationId(conversationId);
  };

  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[--color-foreground]">
              Atendimento Live
            </h1>
            <p className="text-sm text-[--color-muted-foreground]">
              Estrutura do atendimento com mensageria WhatsApp Live
            </p>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Sidebar - Lista de Conversas */}
        <div className="w-80 border-r border-[--color-border] flex flex-col bg-[--color-card]">
          {/* Tabs */}
          <div className="flex border-b border-[--color-border]">
            <button className="flex-1 px-4 py-2 text-sm font-medium text-[--color-foreground] border-b-2 border-[--color-primary]">
              Fila ({queueConversations.length})
            </button>
            <button className="flex-1 px-4 py-2 text-sm font-medium text-[--color-muted-foreground]">
              Ativas ({activeConversations.length})
            </button>
          </div>

          {/* Lista de Conversas */}
          <div className="flex-1 overflow-y-auto">
            <ConversationList
              conversations={queueConversations}
              emptyMessage="Nenhuma conversa na fila"
              selectedConversationId={selectedConversationId || undefined}
              onSelectConversation={handleSelectConversation}
              showAssumeButton={true}
              onLoadMore={loadMoreConversations}
              hasMore={hasMoreConversations}
            />
          </div>
        </div>

        {/* Área de Chat */}
        <div className="flex-1 flex flex-col bg-[--color-background]">
          {selectedConversationId ? (
            <>
              {/* Header do Chat */}
              <div className="flex-shrink-0 px-4 py-3 border-b border-[--color-border] bg-[--color-card]">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-[--color-foreground]">
                      {allConversations.find(c => c.id === selectedConversationId)?.client_name || 'Conversa'}
                    </h3>
                    <p className="text-xs text-[--color-muted-foreground]">
                      {allConversations.find(c => c.id === selectedConversationId)?.client_phone || ''}
                    </p>
                  </div>
                  {queueConversations.some(c => c.id === selectedConversationId) && (
                    <Button
                      size="sm"
                      onClick={() => handleAssumeConversation(selectedConversationId)}
                      disabled={assumeConversation.isPending}
                    >
                      {assumeConversation.isPending ? 'Assumindo...' : 'Assumir Conversa'}
                    </Button>
                  )}
                </div>
              </div>

              {/* Lista de Mensagens */}
              <div className="flex-1 overflow-y-auto">
                <MessageList
                  messages={messages}
                  conversationId={selectedConversationId}
                  onLoadMore={loadMore}
                  hasMore={hasMore}
                />
              </div>

              {/* Input de Mensagem */}
              <div className="flex-shrink-0 px-4 py-3 border-t border-[--color-border] bg-[--color-card]">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Digite sua mensagem..."
                    className="flex-1 px-4 py-2 rounded-lg border border-[--color-border] bg-[--color-background] text-[--color-foreground] focus:outline-none focus:ring-2 focus:ring-[--color-primary]"
                  />
                  <Button>Enviar</Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-[--color-muted-foreground]">Selecione uma conversa para começar</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

