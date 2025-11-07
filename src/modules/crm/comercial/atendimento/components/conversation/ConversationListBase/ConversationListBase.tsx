import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Eye } from "lucide-react";
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { WhatsAppSyncButton } from '../../integration/WhatsAppSyncButton';
import { WhatsAppActions } from '../../integration/WhatsAppActions';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useAssignConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversationTypeIndicator } from '../ConversationTypeIndicator';
import { ConversationActions } from '../ConversationActions';
import styles from './ConversationListBase.module.css';

/**
 * ARQUITETURA OOP - TEMPLATE METHOD PATTERN
 * 
 * Esta classe abstrata implementa o Template Method Pattern para o sistema de conversas.
 * Ela define a estrutura comum para diferentes tipos de listas de conversas 
 * (Ativas, Fila, Todas) e fornece pontos de extensão específicos.
 * 
 * BENEFÍCIOS:
 * - Elimina ~700 linhas de código duplicado
 * - Centraliza lógica comum (formatação, utilitários)
 * - Facilita manutenção e extensibilidade
 * - Garante consistência entre componentes
 * 
 * PADRÕES UTILIZADOS:
 * - Template Method: estrutura comum com métodos abstratos
 * - Strategy Pattern: configurações específicas por tipo
 * - Single Responsibility: cada método tem uma responsabilidade
 */
export abstract class ConversationListConfig {
  // ====== PROPRIEDADES ABSTRATAS - DEVEM SER IMPLEMENTADAS PELAS SUBCLASSES ======
  
  /** Título exibido no cabeçalho da lista */
  abstract title: string;
  
  /** Ícone representativo do tipo de conversa */
  abstract icon: React.ComponentType<{ className?: string }>;
  
  /** Mensagem quando não há conversas */
  abstract emptyStateMessage: string;
  
  /** Submensagem explicativa do estado vazio */
  abstract emptyStateSubMessage: string;
  
  /** Cor da borda do card (Tailwind CSS class) */
  abstract borderColor: string;
  
  // ====== TEMPLATE METHODS - DEFINEM O COMPORTAMENTO ESPECÍFICO ======
  
  /**
   * Filtra conversas baseado no tipo da lista.
   * 
   * EXEMPLOS:
   * - Conversas Ativas: status === 'assigned' && assigned_to existe
   * - Fila: status === 'open' && !assigned_to
   * - Todas: sem filtro
   * 
   * @param conversations Array de conversas brutas
   * @returns Array filtrado conforme regras do tipo
   */
  abstract filterConversations(conversations: ChatConversation[]): ChatConversation[];
  
  /**
   * Define critério de ordenação das conversas.
   * 
   * ESTRATÉGIAS COMUNS:
   * - Por prioridade (alta → baixa)
   * - Por tempo de espera (mais antigo → mais novo)
   * - Por data de último contato
   * 
   * @param conversations Array já filtrado
   * @returns Array ordenado conforme critério específico
   */
  abstract sortConversations(conversations: ChatConversation[]): ChatConversation[];
  
  /**
   * Determina se deve exibir botão "Assumir Conversa".
   * 
   * LÓGICA POR TIPO:
   * - Ativas: false (já atribuídas)
   * - Fila: true (precisa assumir)  
   * - Todas: depende do status
   * 
   * @param conversation Conversa individual
   * @returns true se deve mostrar botão
   */
  abstract showAssignButton(conversation: ChatConversation): boolean;
  
  /**
   * Customiza badges adicionais específicas do tipo.
   * 
   * EXEMPLOS:
   * - Ativas: badge "Atribuída", tags
   * - Fila: posição na fila, tempo de espera
   * - Todas: status completo, responsável
   * 
   * @param conversation Conversa para criar badges
   * @returns Array de configurações de badge
   */
  abstract getAdditionalBadges(conversation: ChatConversation): Array<{
    variant: 'default' | 'secondary' | 'destructive' | 'outline';
    className: string;
    icon: string;
    label: string;
  }>;
  
  /**
   * Define ações específicas disponíveis para cada tipo.
   * 
   * IMPLEMENTAÇÕES:
   * - Ativas: ConversationActions básicas
   * - Fila: ações de atribuição  
   * - Todas: WhatsAppActions completas
   * 
   * @param conversation Conversa para criar ações
   * @param handlers Callbacks disponíveis
   * @returns Elemento React com ações customizadas
   */
  abstract getCustomActions(conversation: ChatConversation, handlers: any): React.ReactNode;

  // ====== MÉTODOS UTILITÁRIOS COMPARTILHADOS ======
  // Estes métodos fornecem funcionalidades comuns a todos os tipos
  
  /**
   * Formata número de telefone brasileiro.
   * 
   * FORMATO RESULTANTE:
   * - 11 dígitos: (99) 99999-9999
   * - 10 dígitos: (99) 9999-9999
   * 
   * @param phone Telefone bruto
   * @returns Telefone formatado ou null se inválido
   */
  formatPhone(phone?: string): string | null {
    if (!phone) return null;
    
    // Remove todos os caracteres não numéricos
    const numbers = phone.replace(/\D/g, '');
    if (numbers.length < 10) return null;
    
    // Formata conforme quantidade de dígitos
    if (numbers.length === 11) {
      // Celular: (XX) XXXXX-XXXX
      return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
    } else if (numbers.length === 10) {
      // Fixo: (XX) XXXX-XXXX
      return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`;
    }
    
    return null;
  }

  /**
   * Determina cor da badge de prioridade.
   * 
   * MAPEAMENTO:
   * - 3 (Alta): destructive (vermelho)
   * - 2 (Média): secondary (cinza)
   * - 1 ou undefined (Baixa): outline (borda)
   * 
   * @param priority Nível de prioridade (1-3)
   * @returns Variant do Badge component
   */
  getPriorityColor(priority?: number): 'destructive' | 'secondary' | 'outline' {
    switch (priority) {
      case 3: return 'destructive';  // Alta prioridade - vermelho
      case 2: return 'secondary';    // Média prioridade - cinza
      default: return 'outline';     // Baixa prioridade - borda
    }
  }

  /**
   * Converte número de prioridade em texto legível.
   * 
   * @param priority Nível numérico (1-3)
   * @returns Label em português
   */
  getPriorityLabel(priority?: number): string {
    switch (priority) {
      case 3: return 'Alta';
      case 2: return 'Média';
      default: return 'Baixa';
    }
  }

  /**
   * Calcula tempo decorrido desde último contato.
   * 
   * FORMATOS:
   * - < 1min: "Agora"
   * - < 60min: "Xmin atrás"
   * - < 24h: "Xh atrás"
   * - >= 24h: "Xd atrás"
   * 
   * @param lastContact Data/hora do último contato
   * @returns String formatada com tempo decorrido
   */
  getLastContactTime(lastContact: string): string {
    const now = new Date();
    const contact = new Date(lastContact);
    const diff = Math.floor((now.getTime() - contact.getTime()) / (1000 * 60)); // minutos
    
    if (diff < 1) return 'Agora';
    if (diff < 60) return `${diff}min atrás`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h atrás`;
    return `${Math.floor(diff / 1440)}d atrás`;
  }

  /**
   * Calcula tempo de espera de forma compacta (para fila).
   * 
   * DIFERENÇA com getLastContactTime:
   * - Formato mais compacto
   * - Usado especificamente em ConversasFilaConfig
   * - Não inclui "atrás"
   * 
   * @param lastContact Data/hora do último contato
   * @returns String compacta com tempo de espera
   */
  getWaitTime(lastContact: string): string {
    const now = new Date();
    const contact = new Date(lastContact);
    const diff = Math.floor((now.getTime() - contact.getTime()) / (1000 * 60)); // minutos
    
    if (diff < 1) return 'Agora';
    if (diff < 60) return `${diff}min`;
    return `${Math.floor(diff / 60)}h${diff % 60}min`;
  }
}

/**
 * INTERFACE DO COMPONENTE BASE
 * 
 * Props necessárias para o funcionamento do componente base.
 * Utiliza Strategy Pattern através da prop 'config' para personalização.
 */
interface ConversationListBaseProps {
  /** Configuração específica do tipo de conversa (Strategy Pattern) */
  config: ConversationListConfig;
  
  /** Callback para seleção de conversa */
  onSelectConversation: (conversationId: string) => void;
  
  /** Array de conversas a serem exibidas (opcional) */
  conversations?: ChatConversation[];
  
  /** Estado de carregamento */
  isLoading?: boolean;
  
  /** ID da conversa atualmente selecionada */
  selectedConversation?: string | null;
  
  /** Callback para mudança de status (usado em algumas configurações) */
  handleStatusChange?: (conversationId: string, newStatus: string) => void;
}

/**
 * COMPONENTE BASE PARA LISTAS DE CONVERSAS
 * 
 * Este componente implementa a lógica comum de renderização para todos os tipos
 * de listas de conversas. Utiliza o Strategy Pattern através da prop 'config'
 * para personalizar comportamentos específicos.
 * 
 * ARQUITETURA:
 * - Recebe uma configuração (ConversationListConfig) que define comportamentos
 * - Aplica filtros e ordenação usando métodos da configuração
 * - Renderiza UI comum com customizações específicas
 * - Gerencia hooks comuns (autenticação, atribuição)
 * 
 * VANTAGENS:
 * - Reutilização de código (elimina ~500 linhas duplicadas)
 * - Consistência visual entre tipos
 * - Facilita manutenção centralizada
 * - Permite extensão sem modificação
 */
const ConversasListaBase: React.FC<ConversationListBaseProps> = ({
  config,
  onSelectConversation,
  conversations = [],
  isLoading = false,
  selectedConversation,
  handleStatusChange
}) => {
  // ====== HOOKS COMPARTILHADOS ======
  const { user } = useAuth();
  const assignConversation = useAssignConversation();
  
  // Extrai ícone da configuração para uso no JSX
  const Icon = config.icon;

  // ====== HANDLERS DE EVENTOS ======
  
  /**
   * Atribui conversa ao usuário atual.
   * Usado quando usuário clica em "Assumir Conversa".
   */
  const handleAssign = (conversation: ChatConversation) => {
    if (!user) return;
    assignConversation.mutate({
      conversationId: conversation.id,
      userId: user.id
    });
  };

  // ====== APLICAÇÃO DO TEMPLATE METHOD PATTERN ======
  
  // Aplica filtros específicos do tipo de conversa
  const filteredConversations = config.filterConversations(conversations);
  
  // Aplica ordenação específica do tipo
  const sortedConversations = config.sortConversations(filteredConversations);

  // ====== ESTADOS DE RENDERIZAÇÃO ======
  
  // Estado de loading
  if (isLoading) {
    return (
      <Card className={styles.card}>
        <CardHeader>
          <div className={styles.header}>
            <CardTitle className={styles.title}>
              <Icon className={styles.titleIcon} />
              {config.title}
            </CardTitle>
            <WhatsAppSyncButton variant="outline" size="sm" />
          </div>
        </CardHeader>
        <CardContent className={styles.loadingState}>
          <div className={styles.loadingText}>Carregando conversas...</div>
        </CardContent>
      </Card>
    );
  }

  // ====== RENDERIZAÇÃO PRINCIPAL ======
  return (
    <Card className={styles.card}>
      <CardHeader>
        <div className={styles.header}>
          <CardTitle className={styles.title}>
            <Icon className={styles.titleIcon} />
            {config.title}
            <Badge variant="secondary" className={styles.countBadge}>
              {sortedConversations.length}
            </Badge>
          </CardTitle>
          <WhatsAppSyncButton variant="outline" size="sm" />
        </div>
      </CardHeader>
      <CardContent className={styles.content}>
        {sortedConversations.length === 0 ? (
          <div className={styles.emptyState}>
            <Icon className={styles.emptyIcon} />
            <p className={styles.emptyTitle}>{config.emptyStateMessage}</p>
            <p className={styles.emptySubtitle}>{config.emptyStateSubMessage}</p>
          </div>
        ) : (
          sortedConversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`${styles.conversationItem} ${
                selectedConversation === conversation.id ? styles.conversationItemSelected : ''
              }`}
              onClick={() => onSelectConversation(conversation.id)}
            >
              {/* Cabeçalho com nome e badges */}
              <div className={styles.itemHeader}>
                <div className={styles.itemLeft}>
                  <h4 className={styles.itemName}>{conversation.client_name}</h4>
                  {config.formatPhone(conversation.client_phone) && (
                    <p className={styles.itemPhone}>{config.formatPhone(conversation.client_phone)}</p>
                  )}
                </div>
                
                <div className={styles.itemRight}>
                  <Badge variant={config.getPriorityColor(conversation.conv_priority)} className={styles.priorityBadge}>
                    {conversation.conv_priority === 3 && <span>⚠️</span>}
                    <span>{config.getPriorityLabel(conversation.conv_priority)}</span>
                  </Badge>
                  
                  {/* Badges adicionais específicos do tipo */}
                  <div className={styles.additionalBadges}>
                    {config.getAdditionalBadges(conversation).map((badge, index) => (
                      <Badge 
                        key={index}
                        variant={badge.variant} 
                        className={`${styles.additionalBadge} ${badge.className}`}
                      >
                        <span>{badge.icon}</span>
                        <span>{badge.label}</span>
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {/* Prévia da mensagem */}
              <div className={styles.messagePreview}>
                <div className={`${styles.messageBox} ${config.borderColor}`} style={{ borderLeftColor: config.borderColor }}>
                  {conversation.conv_last_message || (
                    <span className={styles.emptyMessage}>
                      💬 <span>Sem mensagens</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Canal e informações extras */}
              <div className={styles.metadata}>
                <Badge variant="outline" className={styles.channelBadge}>
                  {conversation.conv_channel}
                </Badge>
                {(conversation as any).conversation_type && (
                  <ConversationTypeIndicator 
                    conversationType={(conversation as any).conversation_type as 'individual' | 'group'}
                    clientName={conversation.client_name}
                  />
                )}
                {conversation.conv_channel === 'whatsapp' && conversation.wa_instance_name && (
                  <Badge variant="secondary" className={styles.instanceBadge}>
                    <span>📱</span>
                    <span>{conversation.wa_instance_name}</span>
                  </Badge>
                )}
              </div>

              {/* Ações e Tempo */}
              <div className={styles.footer}>
                <div className={styles.lastContact}>
                  Último contato: {config.getLastContactTime(conversation.conv_last_contact_at)}
                </div>
                <div className={styles.actions}>
                  <Button
                    variant="outline"
                    size="sm"
                    className={styles.viewButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectConversation(conversation.id);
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
                        handleAssign(conversation);
                      }}
                      disabled={assignConversation.isPending}
                      className={styles.assignButton}
                    >
                      {assignConversation.isPending ? 'Assumindo...' : 'Assumir'}
                    </Button>
                  )}
                  
                  {/* Ações customizadas */}
                  {config.getCustomActions(conversation, {
                    onSelectConversation,
                    handleStatusChange,
                    assignConversation
                  })}
                </div>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};

export { ConversasListaBase };
export default ConversasListaBase;
