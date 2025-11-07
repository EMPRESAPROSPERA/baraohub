import React from 'react';
import { Building2 } from 'lucide-react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversationListConfig } from '../ConversasListaBase/ConversationListConfig';
import { ConversationActions } from '../../conversation/ConversationActions';

/**
 * Configuração para conversas vindas do CRM.
 * 
 * CARACTERÍSTICAS:
 * - Filtra conversas categorizadas como 'crm'
 * - Mostra dados de negócio quando disponível
 * - Prioriza conversas com maior potencial de fechamento
 * - Badge específica para leads convertidos
 * - Ações integradas com dados do negócio
 */
export class ConversasCRMConfig extends ConversationListConfig {
  // ====== CONFIGURAÇÕES VISUAIS ======
  title = 'Conversas CRM';
  icon = Building2;
  emptyStateMessage = 'Nenhuma conversa do CRM';
  emptyStateSubMessage = 'Conversas vindas do CRM aparecerão aqui';
  borderColor = 'border-mp-lavender';

  /**
   * FILTRO: Apenas conversas do CRM
   */
  filterConversations(conversations: ChatConversation[]): ChatConversation[] {
    return conversations.filter(conv => 
      conv.conv_category === 'crm' ||
      conv.crm_deal_id || 
      conv.crm_moved
    );
  }

  /**
   * ORDENAÇÃO: Por prioridade e potencial
   */
  sortConversations(conversations: ChatConversation[]): ChatConversation[] {
    return conversations.sort((a, b) => {
      const aHasNegocio = a.crm_deal_id ? 1 : 0;
      const bHasNegocio = b.crm_deal_id ? 1 : 0;
      if (aHasNegocio !== bHasNegocio) return bHasNegocio - aHasNegocio;
      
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
   * BADGES ESPECÍFICAS: CRM + Negócio
   */
  getAdditionalBadges(conversation: ChatConversation) {
    const badges = [];
    
    badges.push({
      variant: 'default' as const,
      className: 'bg-mp-lavender text-white',
      icon: '🏢',
      label: 'CRM'
    });

    if (conversation.crm_deal_id) {
      badges.push({
        variant: 'outline' as const,
        className: 'bg-mp-success-green/10 text-mp-success-green border-mp-success-green/20',
        icon: '💼',
        label: 'Negócio Ativo'
      });
    }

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
   * AÇÕES CUSTOMIZADAS: CRM específicas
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

