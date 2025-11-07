import React from 'react';
import { ConversationCard } from '../ConversationCard/ConversationCard';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';
import styles from './ConversationList.module.css';

interface ConversationListProps {
  conversations: ChatConversation[];
  emptyMessage: string;
  showAssumeButton?: boolean;
}

export const ConversationList: React.FC<ConversationListProps> = ({ 
  conversations, 
  emptyMessage,
  showAssumeButton = false
}) => {
  if (conversations.length === 0) {
    return (
      <div className={styles.emptyState}>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.list}>
        {conversations.map((conversation) => (
          <ConversationCard 
            key={conversation.id} 
            conversation={conversation}
            showAssumeButton={showAssumeButton}
          />
        ))}
      </div>
    </div>
  );
};