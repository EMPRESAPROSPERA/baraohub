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
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return '';
      }
      return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  // Verificar se é mensagem de mídia sem conteúdo de texto
  const isMediaMessage = message.msg_type && message.msg_type !== 'text';
  const hasContent = message.msg_content && message.msg_content.trim() !== '';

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
        {hasContent && (
          <p className="text-sm whitespace-pre-wrap break-words">
            {message.msg_content}
          </p>
        )}
        {isMediaMessage && !hasContent && (
          <p className="text-sm italic opacity-75">
            {message.msg_type === 'audio' && '🎵 Áudio'}
            {message.msg_type === 'image' && '🖼️ Imagem'}
            {message.msg_type === 'video' && '🎥 Vídeo'}
            {message.msg_type === 'document' && '📄 Documento'}
            {!['audio', 'image', 'video', 'document'].includes(message.msg_type || '') && `[${message.msg_type}]`}
          </p>
        )}
        {!hasContent && !isMediaMessage && (
          <p className="text-sm italic opacity-75">
            (Mensagem vazia)
          </p>
        )}
        {message.ts_message && (
          <p className={cn(
            "text-xs mt-1",
            isAgent ? "text-white/70" : "text-[--color-muted-foreground]"
          )}>
            {formatTime(message.ts_message)}
          </p>
        )}
      </div>
    </div>
  );
};

