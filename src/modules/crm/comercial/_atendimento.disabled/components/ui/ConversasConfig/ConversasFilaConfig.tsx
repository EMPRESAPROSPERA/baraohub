import React from 'react';
import { Clock } from 'lucide-react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversationListConfig } from '../ConversasListaBase/ConversationListConfig';
import { ConversationActions } from '../../conversation/ConversationActions';

/**
 * Configuração para conversas aguardando atendimento.
 * 
 * CARACTERÍSTICAS:
 * - Filtra conversas abertas sem responsável (open, pending)
 * - Prioriza por urgência (casos críticos primeiro)
 * - Sempre permite assumir conversas
 * - Mostra posição na fila quando disponível
 * - Exibe tempo de espera customizado
 */
export class ConversasFilaConfig extends ConversationListConfig {
  // ====== CONFIGURAÇÕES VISUAIS ======
  title = 'Fila de Atendimento';
  icon = Clock;
  emptyStateMessage = 'Nenhuma conversa na fila';
  emptyStateSubMessage = 'As conversas em espera aparecerão aqui';
  borderColor = 'border-yellow-400';

  /**
   * FILTRO: Conversas aguardando atendimento
   */
  filterConversations(conversations: ChatConversation[]): ChatConversation[] {
    return conversations.filter(conv => 
      (conv.conv_status === 'open' || conv.conv_status === 'pending') && 
      !conv.conv_assigned_to
    );
  }

  /**
   * ORDENAÇÃO: Por prioridade (urgente → normal)
   */
  sortConversations(conversations: ChatConversation[]): ChatConversation[] {
    return conversations.sort((a, b) => (b.conv_priority || 1) - (a.conv_priority || 1));
  }

  /**
   * BOTÃO ASSUMIR: Sempre disponível
   */
  showAssignButton(conversation: ChatConversation): boolean {
    return true;
  }

  /**
   * BADGES ESPECÍFICAS: Posição na fila
   */
  getAdditionalBadges(conversation: ChatConversation) {
    const badges = [];
    
    if (conversation.conv_queue_position) {
      badges.push({
        variant: 'outline' as const,
        className: 'bg-orange-50 text-orange-700 border-orange-300',
        icon: '📍',
        label: `#${conversation.conv_queue_position} na fila`
      });
    }

    const waitTime = this.getWaitTime(conversation.conv_created_at);
    badges.push({
      variant: 'outline' as const,
      className: 'bg-yellow-50 text-yellow-700 border-yellow-300',
      icon: '⏰',
      label: `Aguarda: ${waitTime}`
    });

    return badges;
  }

  /**
   * AÇÕES CUSTOMIZADAS: Ações de atribuição
   */
  getCustomActions(conversation: ChatConversation, handlers: any): React.ReactNode {
    return (
      <ConversationActions
        conversation={conversation}
        onView={() => handlers.onSelectConversation(conversation.id)}
        showViewButton={false}
        isActiveConversation={false}
      />
    );
  }

  /**
   * TEMPO DE CONTATO CUSTOMIZADO: Mostra tempo de espera
   */
  getLastContactTime(lastContact: string): string {
    return `Aguarda: ${this.getWaitTime(lastContact)}`;
  }
}

