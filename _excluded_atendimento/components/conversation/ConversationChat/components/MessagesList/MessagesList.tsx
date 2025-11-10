import React from 'react';
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { MessageCircle } from 'lucide-react';
import { MessageItem } from '@/modules/crm/comercial/atendimento/components/message/components/MessageItem/MessageItem';
import styles from './MessagesList.module.css';

export interface MessagesListProps {
  messages: any[];
  isLoading: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement>;
}

export const MessagesList: React.FC<MessagesListProps> = ({
  messages,
  isLoading,
  messagesEndRef,
}) => {
  return (
    <div className={styles.container}>
      <ScrollArea className={styles.scrollArea}>
        {isLoading ? (
          <div className={styles.loadingState}>
            <div className={styles.spinner} />
          </div>
        ) : messages && messages.length > 0 ? (
          <div className={styles.messagesContent}>
            <div className={styles.messagesInfo}>
              📨 {messages.length} mensagens carregadas | Última atualização: {new Date().toLocaleTimeString('pt-BR')}
            </div>
            {messages.map((msg) => (
              <MessageItem 
                key={msg.id} 
                message={{
                  id: msg.id,
                  message: msg.msg_content,
                  sender_type: msg.sender_is_agent ? 'agent' : 'client',
                  sender_name: msg.sender_name,
                  timestamp: msg.timestamp,
                  wa_timestamp: msg.wa_timestamp,
                  message_type: msg.msg_type,
                  attachments: msg.attachments
                }} 
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        ) : (
          <div className={styles.emptyState}>
            <MessageCircle className={styles.emptyStateIcon} />
            <p className={styles.emptyStateText}>Nenhuma mensagem ainda</p>
            <p className={styles.emptyStateSubtext}>Inicie a conversa enviando uma mensagem</p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
};


