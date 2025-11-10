/**
 * Classe base abstrata para configuração dos tipos de conversa
 * 
 * Implementa o padrão Strategy para diferentes tipos de listas de conversas.
 */
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';

export abstract class ConversationListConfig {
  abstract title: string;
  abstract icon: React.ComponentType<{ className?: string }>;
  abstract emptyStateMessage: string;
  abstract emptyStateSubMessage: string;
  abstract borderColor: string;
  
  // Método para filtrar conversas - cada tipo implementa sua lógica
  abstract filterConversations(conversations: ChatConversation[]): ChatConversation[];
  
  // Método para ordenar conversas
  abstract sortConversations(conversations: ChatConversation[]): ChatConversation[];
  
  // Método para determinar se mostra botão de assumir
  abstract showAssignButton(conversation: ChatConversation): boolean;
  
  // Método para customizar badges adicionais
  abstract getAdditionalBadges(conversation: ChatConversation): Array<{
    variant: 'default' | 'secondary' | 'destructive' | 'outline';
    className: string;
    icon: string;
    label: string;
  }>;
  
  // Método para customizar ações específicas
  abstract getCustomActions(conversation: ChatConversation, handlers: any): React.ReactNode;

  // Métodos utilitários compartilhados
  formatPhone(phone?: string): string | null {
    if (!phone) return null;
    
    const numbers = phone.replace(/\D/g, '');
    if (numbers.length < 10) return null;
    
    if (numbers.length === 11) {
      return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
    } else if (numbers.length === 10) {
      return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`;
    }
    
    return null;
  }

  getPriorityColor(priority?: number): 'destructive' | 'secondary' | 'outline' {
    switch (priority) {
      case 3: return 'destructive';
      case 2: return 'secondary';
      default: return 'outline';
    }
  }

  getPriorityLabel(priority?: number): string {
    switch (priority) {
      case 3: return 'Alta';
      case 2: return 'Média';
      default: return 'Baixa';
    }
  }

  getLastContactTime(lastContact: string): string {
    const now = new Date();
    const contact = new Date(lastContact);
    const diff = Math.floor((now.getTime() - contact.getTime()) / (1000 * 60));
    
    if (diff < 1) return 'Agora';
    if (diff < 60) return `${diff}min atrás`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h atrás`;
    return `${Math.floor(diff / 1440)}d atrás`;
  }

  getWaitTime(lastContact: string): string {
    const now = new Date();
    const contact = new Date(lastContact);
    const diff = Math.floor((now.getTime() - contact.getTime()) / (1000 * 60));
    
    if (diff < 1) return 'Agora';
    if (diff < 60) return `${diff}min`;
    return `${Math.floor(diff / 60)}h${diff % 60}min`;
  }
}

