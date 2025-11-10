import React from 'react';
import { MessageInput } from './components/MessageInput';
import { MessageItem } from './components/MessageItem';
import { MessageProps } from './utils/types';
import styles from './Message.module.css';

/**
 * Componente principal de mensagens
 * Orquestra MessageInput e MessageItem para criar interface completa
 */
export const Message: React.FC<MessageProps> = React.memo(({
  messages = [],
  message = '',
  onChange,
  onSend,
  onAttachmentAdd,
  attachments = [],
  onAttachmentRemove,
  isLoading = false,
  className = ''
}) => {
  return (
    <div className={`${styles.messageContainer} ${className}`}>
      {/* Lista de mensagens */}
      <div className={styles.messagesList}>
        {messages.map((msg) => (
          <MessageItem key={msg.id} message={msg} />
        ))}
      </div>

      {/* Input de mensagem */}
      <MessageInput
        message={message}
        onChange={onChange}
        onSend={onSend}
        onAttachmentAdd={onAttachmentAdd}
        attachments={attachments}
        onAttachmentRemove={onAttachmentRemove}
        isLoading={isLoading}
      />
    </div>
  );
});

Message.displayName = 'Message';
