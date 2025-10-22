import React from 'react';
import { ConversationCard } from './ConversationCard';
import { ChatConversation } from '@/modules/comercial/atendimento/hooks/useConversationsSegmented';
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