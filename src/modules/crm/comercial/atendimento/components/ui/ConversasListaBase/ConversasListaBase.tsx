/**
 * ConversasListaBase - Componente Refatorado ✨
 * 
 * REFATORAÇÃO COMPLETA:
 * ❌ ANTES: 373 linhas (classe + componente)
 * ✅ DEPOIS: ~150 linhas (orquestrador) + subcomponentes modulares
 * 
 * Arquitetura:
 * ✅ Component Folder Pattern
 * ✅ Classe abstrata separada
 * ✅ Subcomponentes reutilizáveis
 * ✅ Hooks privados
 * ✅ CSS Module integrado
 * ✅ Totalmente testável
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { RefreshCw } from 'lucide-react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useAssignConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { useLogControl } from '@/core/modules/debug-control/hooks/useLogControl';
import { TransferConversationModal } from '@/modules/crm/comercial/atendimento/components/modals/TransferConversationModal';

// Classe abstrata
import type { ConversationListConfig } from './ConversationListConfig';

// Subcomponentes PRIVADOS
import { LoadingState } from './components/LoadingState';
import { EmptyState } from './components/EmptyState';
import { ConversationCard } from './components/ConversationCard';

// Hooks PRIVADOS
import { useTransferModal } from './hooks/useTransferModal';

// CSS Module
import styles from './ConversasListaBase.module.css';

export interface ConversationListBaseProps {
  config: ConversationListConfig;
  onSelectConversation: (conversationId: string) => void;
  conversations?: ChatConversation[];
  isLoading?: boolean;
  selectedConversation?: string | null;
  handleStatusChange?: (conversationId: string, newStatus: string) => void;
  onRefresh?: () => void;
}

/**
 * Componente base para listas de conversas usando padrão Strategy
 */
export const ConversasListaBase: React.FC<ConversationListBaseProps> = ({
  config,
  onSelectConversation,
  conversations,
  isLoading,
  selectedConversation,
  handleStatusChange,
  onRefresh
}) => {
  // ===== HOOKS DE AUTH =====
  const { user } = useAuth();
  const isLoadingAuth = false;
  const assignConversation = useAssignConversation();
  const { shouldLog: shouldLogDebug } = useLogControl();
  
  const isAdmin = user?.role === 'admin';
  const Icon = config.icon;

  // ===== HOOK DE MODAL =====
  const { transferModal, openTransferModal, closeTransferModal } = useTransferModal();

  // ===== DEBUG =====
  if (shouldLogDebug('conversationDebugEnabled')) {
    console.log('🔍 [ConversasListaBase] Debug admin:', { isAdmin, isLoadingAuth });
  }

  // ===== HANDLERS =====
  const handleAssign = (conversation: ChatConversation) => {
    if (!user) return;
    assignConversation.mutate({
      conversationId: conversation.id,
      userId: user.id
    });
  };

  // ===== LOADING STATE =====
  if (isLoading || isLoadingAuth) {
    return <LoadingState Icon={Icon} title={config.title} />;
  }

  // ===== FILTROS E ORDENAÇÃO =====
  const filteredConversations = config.filterConversations(conversations || []);
  const sortedConversations = config.sortConversations(filteredConversations);
  
  if (shouldLogDebug('conversationDebugEnabled')) {
    console.log(`🔍 [${config.title}] Processamento: ${conversations?.length || 0} → ${sortedConversations.length} conversas`);
  }

  // ===== RENDER =====
  return (
    <Card className={styles.card}>
      <CardHeader className={styles.cardHeader}>
        <div className={styles.headerContent}>
          <CardTitle className={styles.title}>
            <Icon className={styles.titleIcon} />
            {config.title}
            <Badge variant="secondary" className={styles.countBadge}>
              {sortedConversations.length}
            </Badge>
          </CardTitle>
          
          {/* Botão de refresh apenas para Fila de Atendimento */}
          {config.title === 'Fila de Atendimento' && onRefresh && (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onRefresh();
              }}
              className="h-8 w-8 p-0"
              title="Atualizar fila"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className={`${styles.contentArea} space-y-3`}>
        {sortedConversations.length === 0 ? (
          <EmptyState
            Icon={Icon}
            message={config.emptyStateMessage}
            subMessage={config.emptyStateSubMessage}
          />
        ) : (
          sortedConversations.map((conversation) => (
            <ConversationCard
              key={conversation.id}
              conversation={conversation}
              config={config}
              isSelected={selectedConversation === conversation.id}
              isAdmin={isAdmin}
              isAssigning={assignConversation.isPending}
              onSelect={() => onSelectConversation(conversation.id)}
              onAssign={() => handleAssign(conversation)}
              onTransfer={() => openTransferModal(
                conversation.id,
                conversation.conv_assigned_to!,
                conversation.client_name
              )}
              handlers={{
                onSelectConversation,
                handleStatusChange,
                assignConversation
              }}
            />
          ))
        )}
        
        {/* Modal de transferência */}
        <TransferConversationModal
          isOpen={transferModal.isOpen}
          onClose={closeTransferModal}
          conversationId={transferModal.conversationId}
          currentAssignedUserId={transferModal.currentUserId}
          clientName={transferModal.clientName}
        />
      </CardContent>
    </Card>
  );
};

export default ConversasListaBase;



