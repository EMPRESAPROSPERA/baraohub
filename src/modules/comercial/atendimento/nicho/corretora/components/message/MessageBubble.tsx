/**
 * Bubble de mensagem - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { ConversationMessage } from '../../services/messageService';
import { cn } from '@/core/ui/utils';

interface MessageBubbleProps {
  message: ConversationMessage;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isAgent = message.sender_is_agent || message.sender_type === 'agent';

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div
      className={cn(
        "flex w-full",
        isAgent ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "max-w-[70%] rounded-lg px-4 py-2",
          isAgent
            ? "bg-[--color-primary] text-white"
            : "bg-[--color-muted] text-[--color-foreground]"
        )}
      >
        <p className="text-sm whitespace-pre-wrap break-words">
          {message.msg_content}
        </p>
        <p className={cn(
          "text-xs mt-1",
          isAgent ? "text-white/70" : "text-[--color-muted-foreground]"
        )}>
          {formatTime(message.ts_message)}
        </p>
      </div>
    </div>
  );
};

