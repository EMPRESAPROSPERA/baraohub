import React from 'react';
import { MediaRenderer } from '../MessageItens';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MessageItemProps } from '../../utils/types';
import styles from './MessageItem.module.css';

export const MessageItem: React.FC<MessageItemProps> = React.memo(({ message }) => {
  // Definir variáveis de tipo de remetente - seguindo boas práticas de performance
  const isFromAgent = message.sender_type === 'agent';
  const isFromClient = message.sender_type === 'client';
  const isFromSystem = message.sender_type === 'system';

  // Função para formatar timestamp com prioridade para WhatsApp
  const formatMessageTimestamp = () => {
    // Priorizar timestamp do WhatsApp quando disponível
    const timestampToUse = message.wa_timestamp 
      ? new Date(message.wa_timestamp) 
      : new Date(message.timestamp);
    
    return format(timestampToUse, 'HH:mm', { locale: ptBR });
  };

  // Verificar se o timestamp é do WhatsApp
  const isWhatsAppTimestamp = message.wa_timestamp !== null && message.wa_timestamp !== undefined;

  const renderMediaContent = () => {
    // Usar o renderer unificado que trata criptografia/URLs expiradas
    if (!message.msg_type || !message.attachments) return null;
    return <MediaRenderer message={message} />;
  };

  const getBubbleClass = () => {
    if (isFromAgent) return `${styles.bubble} ${styles.bubbleFromAgent}`;
    if (isFromClient) return `${styles.bubble} ${styles.bubbleFromClient}`;
    return `${styles.bubble} ${styles.bubbleFromSystem}`;
  };

  const getContainerClass = () => {
    if (isFromAgent) return `${styles.container} ${styles.containerFromAgent}`;
    return `${styles.container} ${styles.containerFromClient}`;
  };

  return (
    <div className={getContainerClass()}>
      <div className={getBubbleClass()}>
        {message.sender_name && !isFromAgent && (
          <div className={styles.senderName}>
            {message.sender_name}
          </div>
        )}
        
        <div className={styles.messageText}>
          {message.msg_content}
        </div>

        {renderMediaContent()}

        <div className={styles.timestamp}>
          {formatMessageTimestamp()}
          {isWhatsAppTimestamp && (
            <span className={styles.whatsappIndicator} title="Horário oficial do WhatsApp">📱</span>
          )}
          {message.is_read && isFromAgent && (
            <span className={styles.readIndicator}>✓✓</span>
          )}
        </div>
      </div>
    </div>
  );
});

MessageItem.displayName = 'MessageItem';