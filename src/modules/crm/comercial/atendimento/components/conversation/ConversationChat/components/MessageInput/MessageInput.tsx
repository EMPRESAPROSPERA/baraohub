import React from 'react';
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { Send, MessageCircle } from 'lucide-react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';
import styles from './MessageInput.module.css';

export interface MessageInputProps {
  conversation: ChatConversation;
  message: string;
  onMessageChange: (value: string) => void;
  onSend: () => void;
  onKeyPress: (e: React.KeyboardEvent) => void;
  isSending: boolean;
}

export const MessageInput: React.FC<MessageInputProps> = ({
  conversation,
  message,
  onMessageChange,
  onSend,
  onKeyPress,
  isSending,
}) => {
  return (
    <>
      <div className={styles.container}>
        <div className={styles.inputWrapper}>
          <Input
            placeholder={`Bate-papo com ${conversation.client_name}: Escreva uma mensagem ou digite "/" para sua lista de Salesbot`}
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            onKeyPress={onKeyPress}
            className="pr-20"
          />
          <Button
            size="sm"
            onClick={onSend}
            disabled={!message.trim() || isSending}
            className={styles.sendButton}
          >
            <Send className="h-3 w-3" />
          </Button>
        </div>
        <div className={styles.metaInfo}>
          <span>Participantes: 0</span>
          <Button variant="outline" size="sm">
            Nova conversa
          </Button>
        </div>
      </div>

      {conversation.conv_channel === 'whatsapp' && (
        <div className={styles.whatsappAlert}>
          <MessageCircle className="h-4 w-4" />
          <AlertDescription>
            <div className={styles.alertContent}>
              <span className={styles.alertText}>Mensagens serão enviadas via WhatsApp em tempo real para {conversation.client_phone}</span>
              {conversation.wa_instance_name && (
                <Badge variant="outline" className={styles.instanceBadge}>
                  📱 Via: {conversation.wa_instance_name}
                </Badge>
              )}
            </div>
          </AlertDescription>
        </div>
      )}
    </>
  );
};


