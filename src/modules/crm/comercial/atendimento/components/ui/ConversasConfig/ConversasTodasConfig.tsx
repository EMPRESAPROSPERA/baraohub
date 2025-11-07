import React from 'react';
import { MessageSquare } from 'lucide-react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversationListConfig } from '../ConversasListaBase/ConversationListConfig';
import { WhatsAppActions } from '../../integration/WhatsAppActions';

/**
 * Configuração para visualização completa de conversas.
 * 
 * CARACTERÍSTICAS:
 * - Não aplica filtros (mostra todas as conversas)
 * - Ordena por prioridade e depois por data
 * - Botão assumir apenas para não atribuídas
 * - Badges completas de status e atribuição
 * - Ações avançadas com WhatsApp integration
 */
export class ConversasTodasConfig extends ConversationListConfig {
  // ====== CONFIGURAÇÕES VISUAIS ======
  title = 'Todas as Conversas';
  icon = MessageSquare;
  emptyStateMessage = 'Nenhuma conversa encontrada';
  emptyStateSubMessage = 'As conversas aparecerão aqui quando disponíveis';
  borderColor = 'border-blue-400';

  /**
   * FILTRO: Sem filtros aplicados
   */
  filterConversations(conversations: ChatConversation[]): ChatConversation[] {
    return conversations;
  }

  /**
   * ORDENAÇÃO: Híbrida por prioridade e data
   */
  sortConversations(conversations: ChatConversation[]): ChatConversation[] {
    return conversations.sort((a, b) => {
      const priorityDiff = (b.conv_priority || 1) - (a.conv_priority || 1);
      if (priorityDiff !== 0) return priorityDiff;
      
      return new Date(b.conv_last_contact_at).getTime() - new Date(a.conv_last_contact_at).getTime();
    });
  }

  /**
   * BOTÃO ASSUMIR: Apenas para não atribuídas
   */
  showAssignButton(conversation: ChatConversation): boolean {
    return !conversation.conv_assigned_to;
  }

  /**
   * BADGES ESPECÍFICAS: Status completo + Atribuição
   */
  getAdditionalBadges(conversation: ChatConversation) {
    const badges = [];
    
    let statusBadge;
    if (conversation.conv_status === 'assigned') {
      statusBadge = {
        variant: 'default' as const,
        className: '',
        icon: '🎧',
        label: 'Atendendo'
      };
    } else if (conversation.conv_status === 'open') {
      statusBadge = {
        variant: 'secondary' as const,
        className: '',
        icon: '🟢',
        label: 'Aberta'
      };
    } else if (conversation.conv_status === 'pending') {
      statusBadge = {
        variant: 'destructive' as const,
        className: '',
        icon: '⏳',
        label: 'Aguardando'
      };
    }
    
    if (statusBadge) {
      badges.push(statusBadge);
    }

    if (conversation.conv_assigned_to) {
      badges.push({
        variant: 'outline' as const,
        className: 'bg-blue-50 text-blue-700 border-blue-300',
        icon: '👤',
        label: 'Atribuída'
      });
    }

    return badges;
  }

  /**
   * AÇÕES CUSTOMIZADAS: WhatsApp Actions avançadas
   */
  getCustomActions(conversation: ChatConversation, handlers: any): React.ReactNode {
    return (
      <WhatsAppActions
        conversationId={conversation.id}
        status={conversation.conv_status || 'open'}
        clientPhone={conversation.client_phone}
        onStatusChange={(newStatus) => handlers.handleStatusChange?.(conversation.id, newStatus)}
      />
    );
  }
}

