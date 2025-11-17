import React from 'react';
import { MessageCircle } from 'lucide-react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversationListConfig } from '../ConversasListaBase/ConversationListConfig';
import { ConversationActions } from '../../conversation/ConversationActions';

/**
 * Configuração para conversas que estão sendo atendidas ativamente.
 * 
 * CARACTERÍSTICAS:
 * - Filtra conversas com status de atendimento (assigned, atribuida, ativa)
 * - Exibe apenas conversas que têm responsável atribuído
 * - Ordena por prioridade (casos urgentes primeiro)
 * - Não permite assumir conversas (já estão atribuídas)
 * - Mostra badges de atribuição e tags
 */
export class ConversasAtivasConfig extends ConversationListConfig {
  // ====== CONFIGURAÇÕES VISUAIS ======
  title = 'Conversas Ativas';
  icon = MessageCircle;
  emptyStateMessage = 'Nenhuma conversa ativa';
  emptyStateSubMessage = 'As conversas ativas aparecerão aqui';
  borderColor = 'border-green-400';

  /**
   * FILTRO: Conversas em atendimento ativo
   */
  filterConversations(conversations: ChatConversation[]): ChatConversation[] {
    return conversations.filter(conv => 
      (conv.conv_status === 'assigned' || conv.conv_status === 'atribuida' || conv.conv_status === 'ativa') && 
      conv.conv_assigned_to
    );
  }

  /**
   * ORDENAÇÃO: Por prioridade (alta → baixa)
   */
  sortConversations(conversations: ChatConversation[]): ChatConversation[] {
    return conversations.sort((a, b) => (b.conv_priority || 1) - (a.conv_priority || 1));
  }

  /**
   * BOTÃO ASSUMIR: Não disponível
   */
  showAssignButton(conversation: ChatConversation): boolean {
    return !conversation.conv_assigned_to;
  }

  /**
   * BADGES ESPECÍFICAS: Atribuição e Tags
   */
  getAdditionalBadges(conversation: ChatConversation) {
    const badges = [];
    
    if (conversation.conv_assigned_to && conversation.conv_assigned_to_name) {
      badges.push({
        variant: 'default' as const,
        className: 'bg-green-500 text-white font-semibold',
        icon: '👨‍💼',
        label: conversation.conv_assigned_to_name
      });
    } else if (conversation.conv_assigned_to) {
      badges.push({
        variant: 'outline' as const,
        className: 'bg-blue-50 text-blue-700 border-blue-300',
        icon: '👤',
        label: 'Atribuída'
      });
    }

    if (conversation.conv_tags && conversation.conv_tags.length > 0) {
      badges.push({
        variant: 'secondary' as const,
        className: 'bg-purple-100 text-purple-800 border-purple-300',
        icon: '🏷️',
        label: conversation.conv_tags.join(', ')
      });
    }

    return badges;
  }

  /**
   * AÇÕES CUSTOMIZADAS: Ações básicas de conversa
   */
  getCustomActions(conversation: ChatConversation, handlers: any): React.ReactNode {
    return (
      <div className="h-7 w-7 rounded-full bg-muted/50 dark:bg-muted/30 border border-gray-300 flex items-center justify-center hover:bg-muted dark:bg-muted/50 transition-colors">
        <ConversationActions
          conversation={conversation}
          onView={() => handlers.onSelectConversation(conversation.id)}
          showViewButton={false}
          isActiveConversation={true}
        />
      </div>
    );
  }
}

