import React from 'react';
import { ChatConversation } from '../../types';
import { ConversationChat } from '../../conversation/ConversationChat/ConversationChat';
import { MessageSquare } from 'lucide-react';
import styles from './ChatArea.module.css';

export interface ChatAreaProps {
  conversation: ChatConversation | null;
  onConversationDeleted?: () => void;
}

export const ChatArea: React.FC<ChatAreaProps> = ({ 
  conversation,
  onConversationDeleted 
}) => {
  if (!conversation) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyContent}>
          <div className={styles.emptyIcon}>
            <MessageSquare className="h-8 w-8 text-muted-foreground" />
          </div>
          <div className={styles.emptyTextSection}>
            <h3 className={styles.emptyTitle}>Selecione uma conversa</h3>
            <p className={styles.emptyDescription}>
              Escolha uma conversa da lista ao lado para começar o atendimento
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <ConversationChat 
        conversation={conversation}
        onConversationDeleted={onConversationDeleted}
      />
    </div>
  );
};