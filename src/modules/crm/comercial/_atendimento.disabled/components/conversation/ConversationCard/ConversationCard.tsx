// @ts-nocheck
import React, { useState } from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MessageCircle, Clock, User, Bot, Briefcase } from 'lucide-react';
import { ConversationViewModal } from './ConversationViewModal';
// Ajuste: botão de assumir pode estar indisponível neste build
const AssumeConversationButton = (props: any) => null;
import { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversationsSegmented';
import styles from './ConversationCard.module.css';

interface ConversationCardProps {
  conversation: ChatConversation;
  showAssumeButton?: boolean;
}

export const ConversationCard: React.FC<ConversationCardProps> = ({ 
  conversation, 
  showAssumeButton = false 
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalDefaultTab, setModalDefaultTab] = useState('conversa');
  
  const handleCreateNegocio = () => {
    setModalDefaultTab('negocio');
    setIsModalOpen(true);
  };
  
  const handleViewConversation = () => {
    setModalDefaultTab('conversa');
    setIsModalOpen(true);
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'pending':
      case 'open':
        return 'secondary';
      case 'assigned':
        return 'default';
      case 'closed':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Aguardando';
      case 'open':
        return 'Nova';
      case 'assigned':
        return 'Em Atendimento';
      case 'closed':
        return 'Finalizada';
      default:
        return status;
    }
  };

  return (
    <>
      <Card className={styles.card}>
        <CardContent className={styles.content}>
          <div className={styles.header}>
            <div className={styles.headerLeft}>
              <h3 className={styles.clientName}>{conversation.client_name}</h3>
              <div className={styles.badges}>
                {conversation.conv_type === 'group' && (
                  <Badge variant="secondary" className={`${styles.badge} ${styles.groupBadge}`}>Grupo</Badge>
                )}
                {conversation.ai_active && (
                  <Badge variant="outline" className={`${styles.badge} ${styles.aiBadge}`}>
                    <Bot className="h-3 w-3 mr-1" />
                    IA
                  </Badge>
                )}
              </div>
            </div>
            <Badge 
              variant={getStatusVariant(conversation.conv_status)} 
              className={`${styles.badge} ${styles.conv_statusBadge}`}
            >
              {getStatusLabel(conversation.conv_status)}
            </Badge>
          </div>

          {conversation.conv_last_message && (
            <p className={styles.lastMessage}>
              {conversation.conv_last_message}
            </p>
          )}

          <div className={styles.footer}>
            <div className={styles.metadata}>
              <div className={styles.metadataItem}>
                <MessageCircle className="h-3 w-3" />
                <span>{conversation.client_phone}</span>
              </div>
              {conversation.conv_last_contact_at && (
                <div className={styles.metadataItem}>
                  <Clock className="h-3 w-3" />
                  <span>
                    {formatDistanceToNow(new Date(conversation.conv_last_contact_at), { 
                      addSuffix: true,
                      locale: ptBR 
                    })}
                  </span>
                </div>
              )}
              {conversation.conv_assigned_to_name && (
                <div className={styles.metadataItem}>
                  <User className="h-3 w-3" />
                  <span>{conversation.conv_assigned_to_name}</span>
                </div>
              )}
            </div>
            
            <div className={styles.actions}>
              {showAssumeButton && (
                <AssumeConversationButton
                  conversationId={conversation.id}
                  aiActive={conversation.ai_active}
                  isAssigned={!!conversation.conv_assigned_to}
                />
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleCreateNegocio}
                className={styles.crmButton}
              >
                <Briefcase className="h-3 w-3 mr-1" />
                CRM
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleViewConversation}
                className={styles.viewButton}
              >
                Ver
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <ConversationViewModal
        conversation={conversation}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        defaultTab={modalDefaultTab}
      />
    </>
  );
};