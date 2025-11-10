import React from 'react';
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Eye, Clock, ArrowRightLeft } from 'lucide-react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import type { ConversationListConfig } from '../../ConversationListConfig';
import styles from './ConversationCard.module.css';

export interface ConversationCardProps {
  conversation: ChatConversation;
  config: ConversationListConfig;
  isSelected: boolean;
  isAdmin: boolean;
  isAssigning: boolean;
  onSelect: () => void;
  onAssign: () => void;
  onTransfer: () => void;
  handlers: {
    onSelectConversation: (conversationId: string) => void;
    handleStatusChange?: (conversationId: string, newStatus: string) => void;
    assignConversation: any;
  };
}

export const ConversationCard: React.FC<ConversationCardProps> = ({
  conversation,
  config,
  isSelected,
  isAdmin,
  isAssigning,
  onSelect,
  onAssign,
  onTransfer,
  handlers,
}) => {
  return (
    <div
      className={`${styles.card} ${isSelected ? styles.selected : ''}`}
      onClick={onSelect}
    >
      {/* Cabeçalho com nome e badges */}
      <div className={styles.header}>
        <div className={styles.clientInfo}>
          <h4 className={styles.clientName}>{conversation.client_name}</h4>
          {config.formatPhone(conversation.client_phone) && (
            <p className={styles.clientPhone}>
              {config.formatPhone(conversation.client_phone)}
            </p>
          )}
        </div>

        <div className={styles.badges}>
          <Badge
            variant={config.getPriorityColor(conversation.conv_priority)}
            className="text-xs flex items-center gap-1 rounded-lg"
          >
            {conversation.conv_priority === 3 && <span>⚠️</span>}
            <span>{config.getPriorityLabel(conversation.conv_priority)}</span>
          </Badge>

          {/* Badges adicionais específicos do tipo */}
          {config.getAdditionalBadges(conversation).map((badge, index) => (
            <Badge
              key={index}
              variant={badge.variant}
              className={`text-xs flex items-center gap-1 rounded-lg ${badge.className}`}
            >
              <span>{badge.icon}</span>
              <span>{badge.label}</span>
            </Badge>
          ))}
        </div>
      </div>

      {/* Prévia da mensagem */}
      <div className={styles.messagePreview}>
        <div
          className={`${styles.messageContent} ${config.borderColor}`}
        >
          {conversation.conv_last_message || (
            <span className={styles.noMessage}>
              💬 <span>Sem mensagens</span>
            </span>
          )}
        </div>
      </div>

      {/* Canal e informações extras */}
      <div className={styles.conv_channelInfo}>
        <Badge variant="outline" className="text-xs font-medium rounded-lg">
          {conversation.conv_channel}
        </Badge>
        {conversation.conv_channel === 'whatsapp' && conversation.wa_instance_name && (
          <Badge
            variant="secondary"
            className="text-xs bg-mp-success-green/10 text-mp-success-green border-mp-success-green/20 flex items-center gap-1 rounded-lg"
          >
            <span>📱</span>
            <span>{conversation.wa_instance_name}</span>
          </Badge>
        )}
      </div>

      {/* Ações e Tempo */}
      <div className={styles.footer}>
        <div className={styles.timeInfo}>
          <span>Último contato: {config.getLastContactTime(conversation.conv_last_contact_at)}</span>
          {(conversation as any).wait_time_minutes && (
            <span className={styles.waitTime}>
              <Clock className="h-3 w-3" />
              {(conversation as any).wait_time_minutes}min na fila
            </span>
          )}
          {(conversation as any).conv_queue_position && (
            <Badge variant="secondary" className="text-xs">
              #{(conversation as any).conv_queue_position}
            </Badge>
          )}
        </div>

        <div className={styles.actions}>
          <Button
            variant="outline"
            size="sm"
            className="text-xs px-3 py-1 h-7 rounded-full shadow-sm"
            onClick={(e) => {
              e.stopPropagation();
              handlers.onSelectConversation(conversation.id);
            }}
          >
            <Eye className="h-3 w-3 mr-1" />
            Ver
          </Button>

          {config.showAssignButton(conversation) && (
            <Button
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onAssign();
              }}
              disabled={isAssigning}
              className="text-xs px-3 py-1 h-7 rounded-full"
            >
              {isAssigning ? 'Assumindo...' : 'Assumir'}
            </Button>
          )}

          {/* Botão de transferência para admins em conversas atribuídas */}
          {isAdmin && conversation.conv_assigned_to && (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                onTransfer();
              }}
              className="text-xs px-3 py-1 h-7 rounded-full"
            >
              <ArrowRightLeft className="h-3 w-3 mr-1" />
              Transferir
            </Button>
          )}

          {/* Ações customizadas */}
          {config.getCustomActions(conversation, handlers)}
        </div>
      </div>
    </div>
  );
};

