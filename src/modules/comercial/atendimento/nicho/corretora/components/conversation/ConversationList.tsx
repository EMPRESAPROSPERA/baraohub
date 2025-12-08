/**
 * Lista de conversas - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { ConversationListItem } from './ConversationListItem';
import { ChatConversation } from '../../services/conversationService';

interface ConversationListProps {
  conversations: ChatConversation[];
  emptyMessage: string;
  selectedConversationId?: string;
  onSelectConversation: (conversation: ChatConversation) => void;
  showAssumeButton?: boolean;
}

export const ConversationList: React.FC<ConversationListProps> = ({ 
  conversations, 
  emptyMessage,
  selectedConversationId,
  onSelectConversation,
  showAssumeButton = false
}) => {
  if (conversations.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 p-4">
        <p className="text-[--color-muted-foreground] text-sm">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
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
  );
};

