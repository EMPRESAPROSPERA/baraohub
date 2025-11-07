import React from 'react';
import { Avatar, AvatarFallback } from "@/core/ui/library/avatar";
import { Badge } from "@/core/ui/library/badge";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Bot, Clock, Users } from 'lucide-react';
import { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { cn } from '@/core/ui/utils';
import styles from './ConversationListItem.module.css';

interface ConversationListItemProps {
  conversation: any;
  isSelected: boolean;
  onSelect: () => void;
  showSection?: boolean;
}

export const ConversationListItem: React.FC<ConversationListItemProps> = ({
  conversation,
  isSelected,
  onSelect,
  showSection = false
}) => {
  const initials = conversation.client_name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  };

  const getSectionInfo = (section?: 'queue' | 'active') => {
    if (section === 'queue') {
      return {
        icon: Clock,
        label: 'Fila',
        variant: 'secondary' as const,
        color: 'text-mp-coral-pink'
      };
    }
    if (section === 'active') {
      return {
        icon: Users,
        label: 'Ativa',
        variant: 'default' as const,
        color: 'text-mp-success-green'
      };
    }
    return null;
  };

  const sectionInfo = getSectionInfo(conversation.section);

  return (
    <div
      onClick={onSelect}
      className={cn(
        styles.container,
        isSelected && styles.containerSelected
      )}
    >
      {/* Avatar */}
      <Avatar className={styles.avatar}>
        <AvatarFallback className={styles.avatarFallback}>
          {initials}
        </AvatarFallback>
      </Avatar>

      {/* Conteúdo */}
      <div className={styles.content}>
        {/* Linha superior: Nome e timestamp */}
        <div className={styles.header}>
          <h4 className={styles.name}>
            {conversation.client_name}
          </h4>
          <span className={styles.timestamp}>
            {formatTime(conversation.conv_last_contact_at || conversation.conv_updated_at)}
          </span>
        </div>

        {/* Última mensagem */}
        {conversation.conv_last_message && (
          <p className={styles.lastMessage}>
            {conversation.conv_last_message}
          </p>
        )}

        {/* Badges */}
        <div className={styles.badges}>
          {showSection && sectionInfo && (
            <Badge variant={sectionInfo.variant} className={styles.badge}>
              <sectionInfo.icon className={cn(styles.badgeIcon, sectionInfo.color)} />
              {sectionInfo.label}
            </Badge>
          )}
          
          {conversation.ai_active && (
            <Badge variant="outline" className={styles.badge}>
              <Bot className={styles.badgeIcon} />
              IA
            </Badge>
          )}

          {conversation.conv_type === 'group' && (
            <Badge variant="secondary" className={styles.badge}>
              Grupo
            </Badge>
          )}

          {conversation.conv_assigned_to_name && (
            <Badge variant="outline" className={styles.badge}>
              {conversation.conv_assigned_to_name}
            </Badge>
          )}
        </div>
      </div>

      {/* Indicador de não lidas */}
      {conversation.conv_is_waiting && (
        <div className={styles.unreadIndicator}></div>
      )}
    </div>
  );
};