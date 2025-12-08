/**
 * Lista de mensagens - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useEffect, useRef } from 'react';
import { MessageBubble } from './MessageBubble';
import { ConversationMessage } from '../../services/messageService';

interface MessageListProps {
  messages: ConversationMessage[];
  conversationId: string;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  conversationId
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full p-4">
        <p className="text-[--color-muted-foreground] text-sm">Nenhuma mensagem ainda</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 p-4 overflow-y-auto h-full">
      {messages.map((message) => (
        <MessageBubble key={message.sys_id} message={message} />
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
};

