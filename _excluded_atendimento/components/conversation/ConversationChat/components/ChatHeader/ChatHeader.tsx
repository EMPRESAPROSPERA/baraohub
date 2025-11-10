import React from 'react';
import { Avatar, AvatarFallback } from "@/core/ui/library/avatar";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Phone, RefreshCw, Trash2, ArrowLeft, ArrowRight } from 'lucide-react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';
import styles from './ChatHeader.module.css';

export interface ChatHeaderProps {
  conversation: ChatConversation;
  isDeleting: boolean;
  isFetchingEvolution: boolean;
  onRefresh: () => void;
  onDelete: () => void;
  onRetornarPosVenda: () => void;
  onDireccionarCRM: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  conversation,
  isDeleting,
  isFetchingEvolution,
  onRefresh,
  onDelete,
  onRetornarPosVenda,
  onDireccionarCRM,
}) => {
  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.leftSection}>
          <Avatar className={styles.avatar}>
            <AvatarFallback className="bg-mp-lavender/10">
              {conversation.client_name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className={styles.clientInfo}>
            <h3 className={styles.clientName}>{conversation.client_name}</h3>
            <div className={styles.phoneInfo}>
              <Phone className="h-3 w-3" />
              <span>{conversation.client_phone}</span>
              {conversation.conv_channel === 'whatsapp' && (
                <>
                  <span>•</span>
                  <span className={styles.whatsappText}>WhatsApp Lite</span>
                </>
              )}
            </div>
          </div>
        </div>
        
        <div className={styles.rightSection}>
          <Badge variant={conversation.conv_status === 'assigned' ? 'default' : 'secondary'}>
            {conversation.conv_status === 'assigned' ? 'Em Atendimento' : 'Aguardando'}
          </Badge>
          
          {conversation.conv_category === 'pos_venda' && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={onRetornarPosVenda}
                className={`${styles.actionButton} ${styles.returnButton}`}
                title="Finalizar atendimento e retornar ao pós-venda"
              >
                <ArrowLeft className="h-3 w-3" />
                Retornar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onDireccionarCRM}
                className={`${styles.actionButton} ${styles.crmButton}`}
                title="Direcionar para CRM"
              >
                <ArrowRight className="h-3 w-3" />
                CRM
              </Button>
            </>
          )}
          
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isFetchingEvolution || !conversation?.wa_instance_name}
            title="Buscar últimas 50 mensagens do WhatsApp"
            className={styles.refreshButton}
          >
            <RefreshCw className={`h-3 w-3 ${isFetchingEvolution ? 'animate-spin' : ''}`} />
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={onDelete}
            disabled={isDeleting}
            className={styles.deleteButton}
          >
            {isDeleting ? (
              <div className={styles.spinner} />
            ) : (
              <Trash2 className="h-3 w-3" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};


