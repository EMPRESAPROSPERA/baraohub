/**
 * Item de conversa na lista - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Avatar, AvatarFallback } from '@/core/ui/library/avatar';
import { Badge } from '@/core/ui/library/badge';
import { Bot, Clock, Users } from 'lucide-react';
import { ChatConversation } from '../../services/conversationService';
import { cn } from '@/core/ui/utils';

interface ConversationListItemProps {
  conversation: ChatConversation;
  isSelected: boolean;
  onSelect: () => void;
  showAssumeButton?: boolean;
}

export const ConversationListItem: React.FC<ConversationListItemProps> = ({
  conversation,
  isSelected,
  onSelect,
  showAssumeButton = false
}) => {
  const initials = conversation.client_name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '??';

  const formatTime = (dateString?: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  };

  const isInQueue = (conversation.conv_status === 'aberta' || conversation.conv_status === 'aguardando' || conversation.conv_status === 'open' || conversation.conv_status === 'pending') && !conversation.conv_assigned_to;
  const isActive = (conversation.conv_status === 'atribuida' || conversation.conv_status === 'ativa' || conversation.conv_status === 'assigned') && conversation.conv_assigned_to;

  return (
    <div
      onClick={onSelect}
      className={cn(
        "flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors",
        "hover:bg-[--color-muted]/50",
        isSelected && "bg-[--color-primary]/10 border border-[--color-primary]"
      )}
    >
      {/* Avatar */}
      <Avatar className="h-10 w-10 flex-shrink-0">
        <AvatarFallback className="bg-[--color-primary] text-white">
          {initials}
        </AvatarFallback>
      </Avatar>

      {/* Conteúdo */}
      <div className="flex-1 min-w-0">
        {/* Linha superior: Nome e timestamp */}
        <div className="flex items-center justify-between gap-2 mb-1">
          <h4 className="font-semibold text-sm text-[--color-foreground] truncate">
            {conversation.client_name}
          </h4>
          <span className="text-xs text-[--color-muted-foreground] flex-shrink-0">
            {formatTime(conversation.conv_last_contact_at || conversation.conv_updated_at)}
          </span>
        </div>

        {/* Última mensagem */}
        {conversation.conv_last_message && (
          <p className="text-xs text-[--color-muted-foreground] truncate mb-2">
            {conversation.conv_last_message}
          </p>
        )}

        {/* Badges */}
        <div className="flex items-center gap-1 flex-wrap">
          {isInQueue && (
            <Badge variant="secondary" className="text-xs">
              <Clock className="h-3 w-3 mr-1" />
              Fila
            </Badge>
          )}
          
          {isActive && (
            <Badge variant="default" className="text-xs bg-[--color-success]">
              <Users className="h-3 w-3 mr-1" />
              Ativa
            </Badge>
          )}
          
          {conversation.ai_active && (
            <Badge variant="outline" className="text-xs">
              <Bot className="h-3 w-3 mr-1" />
              IA
            </Badge>
          )}

          {conversation.conv_type === 'group' && (
            <Badge variant="secondary" className="text-xs">
              Grupo
            </Badge>
          )}
        </div>
      </div>

      {/* Indicador de não lidas */}
      {conversation.conv_is_waiting && (
        <div className="h-2 w-2 rounded-full bg-[--color-primary] flex-shrink-0 mt-1"></div>
      )}
    </div>
  );
};

