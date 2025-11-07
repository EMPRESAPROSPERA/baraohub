import React, { useState } from 'react';
import { ConversationInbox } from '../../conversation/ConversationInbox';
import { LeadDetailsPanel } from '../../business/LeadDetailsPanel';
import { ConversationChat } from '../../conversation/ConversationChat/ConversationChat';
import { ChatConversation } from '../../types';
import styles from './WhatsAppLayout.module.css';

export interface WhatsAppLayoutProps {
  allConversations: ChatConversation[];
  queueConversations: ChatConversation[];
  activeConversations: ChatConversation[];
  isLoading: boolean;
  onRefreshQueue?: () => void;
}

export const WhatsAppLayout: React.FC<WhatsAppLayoutProps> = ({
  allConversations,
  queueConversations,
  activeConversations,
  isLoading,
  onRefreshQueue
}) => {
  const [selectedConversation, setSelectedConversation] = useState<ChatConversation | null>(null);

  const handleCreateNegocio = () => {
    if (selectedConversation) {
      // Aqui você implementaria a lógica para criar um negócio
      console.log('Criando negócio para conversa:', selectedConversation.id);
      // Você pode abrir um modal ou navegar para uma página de criação de negócio
    }
  };

  return (
    <div className={styles.container}>
      {/* Primeira coluna - Inbox com filtros */}
      <div className={styles.inboxColumn}>
        <ConversationInbox
          conversations={allConversations}
          queueConversations={queueConversations}
          activeConversations={activeConversations}
          selectedConversation={selectedConversation}
          onSelectConversation={setSelectedConversation}
          isLoading={isLoading}
          onRefreshQueue={onRefreshQueue}
        />
      </div>

      {/* Segunda coluna - Detalhes completos do lead */}
      <div className={styles.detailsColumn}>
        {selectedConversation ? (
          <LeadDetailsPanel 
            conversation={selectedConversation} 
            onCreateNegocio={handleCreateNegocio}
          />
        ) : (
          <div className={styles.emptyLeadPanel}>
            <div className={styles.emptyLeadContent}>
              <div className={styles.emptyLeadIcon}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <p className={styles.emptyLeadTitle}>Selecione uma conversa</p>
              <p className={styles.emptyLeadDescription}>para ver os detalhes do lead</p>
            </div>
          </div>
        )}
      </div>

      {/* Terceira coluna - Chat */}
      <div className={styles.chatColumn}>
        <ConversationChat 
          conversation={selectedConversation}
          onConversationDeleted={() => setSelectedConversation(null)}
        />
      </div>
    </div>
  );
};