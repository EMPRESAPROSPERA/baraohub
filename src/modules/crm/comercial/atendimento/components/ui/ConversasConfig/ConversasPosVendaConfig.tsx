import React from 'react';
import { Headphones } from 'lucide-react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversationListConfig } from '../ConversasListaBase/ConversationListConfig';
import { ConversationActions } from '../../conversation/ConversationActions';

/**
 * Configuração para conversas de clientes pós-venda.
 * 
 * CARACTERÍSTICAS:
 * - Filtra conversas categorizadas como 'pos_venda'
 * - Mostra dados do cliente e contratos
 * - Prioriza por situação de cobrança
 * - Badge específica para pós-venda
 * - Ações integradas com dados do cliente
 */
export class ConversasPosVendaConfig extends ConversationListConfig {
  // ====== CONFIGURAÇÕES VISUAIS ======
  title = 'Conversas Pós-Venda';
  icon = Headphones;
  emptyStateMessage = 'Nenhuma conversa pós-venda';
  emptyStateSubMessage = 'Conversas de clientes pós-venda aparecerão aqui';
  borderColor = 'border-mp-pastel-blue';

  /**
   * FILTRO: Apenas conversas pós-venda
   */
  filterConversations(conversations: ChatConversation[]): ChatConversation[] {
    return conversations.filter(conv => 
      conv.conv_category === 'pos_venda'
    );
  }

  /**
   * ORDENAÇÃO: Por urgência de cobrança
   */
  sortConversations(conversations: ChatConversation[]): ChatConversation[] {
    return conversations.sort((a, b) => {
      const priorityDiff = (b.conv_priority || 1) - (a.conv_priority || 1);
      if (priorityDiff !== 0) return priorityDiff;
      
      return new Date(b.conv_last_contact_at).getTime() - new Date(a.conv_last_contact_at).getTime();
    });
  }

  /**
   * BOTÃO ASSUMIR: Disponível se não atribuída
   */
  showAssignButton(conversation: ChatConversation): boolean {
    return !conversation.conv_assigned_to;
  }

  /**
   * BADGES ESPECÍFICAS: Pós-venda + Status
   */
  getAdditionalBadges(conversation: ChatConversation) {
    const badges = [];
    
    badges.push({
      variant: 'default' as const,
      className: 'bg-mp-pastel-blue text-white',
      icon: '📞',
      label: 'Pós-Venda'
    });

    if (conversation.conv_assigned_to) {
      badges.push({
        variant: 'outline' as const,
        className: 'bg-mp-lavender/10 text-mp-lavender border-mp-lavender/20',
        icon: '👤',
        label: 'Atribuída'
      });
    }

    return badges;
  }

  /**
   * AÇÕES CUSTOMIZADAS: Pós-venda específicas
   */
  getCustomActions(conversation: ChatConversation, handlers: any): React.ReactNode {
    return (
      <ConversationActions
        conversation={conversation}
        onView={() => handlers.onSelectConversation(conversation.id)}
        showViewButton={false}
        isActiveConversation={!!conversation.conv_assigned_to}
      />
    );
  }
}

