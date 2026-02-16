/**
 * AtendimentoLiveLayout - Componente Refatorado ✨
 * 
 * REFATORAÇÃO COMPLETA:
 * ❌ ANTES: 573 linhas monolíticas
 * ✅ DEPOIS: ~150 linhas (orquestrador) + subcomponentes modulares
 * 
 * Arquitetura:
 * ✅ Component Folder Pattern
 * ✅ Hooks privados (lógica de negócio)
 * ✅ Subcomponentes reutilizáveis
 * ✅ Utils organizados
 * ✅ CSS Module integrado
 * ✅ Totalmente testável
 */

import React from 'react';
import { TransferConversationModal } from '@/modules/plataforma/atendimento/_base/components/modals/TransferConversationModal';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';

// CHATWOOT MIGRATION HOOKS
import { useChatsChatwoot as useChats } from '../../../hooks/useChatsChatwoot';
// import { useChats, useChatsBackgroundPersist } from '../../../whatsapp-live/hooks/useChats';
// import { usePrefetchLiveConversations } from '../../../whatsapp-live/hooks/usePrefetch';

import { useActiveInstance } from '@/integrations/evolution/contexts/ActiveInstanceContext';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useUserRole } from '@/core/modules/users/hooks/useUserRole';

// Subcomponentes PRIVADOS
import { EmptyLeadPanel } from './components/EmptyLeadPanel';
import { ChatColumnEmpty } from './components/ChatColumnEmpty';
import { ChatArea } from './components/ChatArea';
import { SidebarArea } from './components/SidebarArea';
import { LeadArea } from './components/LeadArea';

// Hooks PRIVADOS
import { useMediaModal } from './hooks/useMediaModal';
import { useTransferModal } from './hooks/useTransferModal';
import { useLeadConversation } from './hooks/useLeadConversation';
import { useLeadPermissions } from './hooks/useLeadPermissions';
import { useLeadActions } from './hooks/useLeadActions';

// CSS Module
import styles from './AtendimentoLiveLayout.module.css';

// CHATWOOT MIGRATION HOOKS
import { MediaModal } from '../../../whatsapp-live';
import { useLiveConversationChatwoot as useLiveConversation } from '../../../hooks/useLiveConversationChatwoot';
// import {
//   MediaModal,
//   useLiveConversation,
// } from '../../../whatsapp-live';

export interface AtendimentoLiveLayoutProps {
  allConversations: ChatConversation[];
  queueConversations: ChatConversation[];
  activeConversations: ChatConversation[];
  isLoading: boolean;
  onRefreshQueue?: () => void;
  onLoadMore?: () => Promise<number | void>;
  hasMore?: () => Promise<boolean>;
}

/**
 * Layout híbrido: mantém inbox e painel de lead do módulo @atendimento
 * e substitui apenas a coluna de chat pela mensageria do whatsapp-live.
 */
export const AtendimentoLiveLayout: React.FC<AtendimentoLiveLayoutProps> = ({
  allConversations,
  queueConversations,
  activeConversations,
  isLoading,
  onRefreshQueue,
  onLoadMore,
  hasMore,
}) => {
  // ===== ESTADO DO SIDEMENU =====
  const [isLeadPanelOpen, setIsLeadPanelOpen] = React.useState(false);

  // ===== HOOKS DE AUTH/ROLE =====
  const { user } = useAuth();
  const { isAdmin } = useUserRole();

  // ===== HOOKS DE MODAL =====
  const { mediaModal, handleOpenMedia, handleCloseMedia } = useMediaModal();
  const { transferModal, handleOpenTransferModal, handleCloseTransferModal } = useTransferModal();

  // ===== HOOKS DO LIVE (mensageria) =====
  const {
    conversationState,
    selectConversation,
    clearCacheAndReload,
    isLoading: conversationLoading,
    selectedConversation: liveSelection,
    loadOlder,
    loadMore, // 🆕 NOVO
    hasMoreMessages, // 🆕 NOVO
    loadingMore, // 🆕 NOVO
  } = useLiveConversation();

  const { activeInstance } = useActiveInstance();

  // Persistência incremental e prefetch (DESATIVADO PARA MIGRACAO SAAS)
  const { chats } = useChats(); 
  // useChatsBackgroundPersist(activeInstance?.instance_name || '', chats);
  /* usePrefetchLiveConversations(activeInstance?.instance_name || '', chats, {
    topN: 3,
    concurrency: 1,
    includeUnreadFirst: true,
    delayBetween: 2000,
  }); */

  // ===== HOOKS DE LEAD =====
  const { leadConversation, refreshSelectedLead } = useLeadConversation(liveSelection, allConversations);
  
  // Debug: Log quando leadConversation muda
  React.useEffect(() => {
    if (liveSelection) {
      console.log('🔄 [AtendimentoLiveLayout] Estado atual:', {
        hasLiveSelection: !!liveSelection,
        liveSelection: {
          conversationId: liveSelection.conversationId,
          lid: liveSelection.lid,
          jid: liveSelection.jid,
          instance: liveSelection.instance
        },
        hasLeadConversation: !!leadConversation,
        leadConversationId: leadConversation?.id,
        allConversationsCount: allConversations.length
      });
    }
  }, [liveSelection, leadConversation, allConversations.length]);
  
  const { canSendMessages, isLeadAssigned } = useLeadPermissions(leadConversation, user?.id);
  const { isReleasing, endRef, handleLeadAssigned, handleReleaseLead, handleMessageSent } = useLeadActions(
    leadConversation,
    liveSelection,
    onRefreshQueue,
    refreshSelectedLead
  );

  // ===== RENDER =====
  return (
    <div className={styles.container}>
      {/* ===== ÁREA 1: Sidebar (Inbox com filtros) ===== */}
      <div className={styles.sidebar}>
        <SidebarArea
          instanceName={activeInstance?.instance_name || ''}
          instanceId={activeInstance?.id}
          allConversations={allConversations}
          queueConversations={queueConversations}
          activeConversations={activeConversations}
          selected={liveSelection}
          onSelectConversation={(sel) => {
            console.log('🎯 [AtendimentoLiveLayout] Conversa selecionada (ANTES de selectConversation):', {
              conversationId: sel.conversationId,
              lid: sel.lid,
              jid: sel.jid,
              instance: sel.instance,
              name: sel.name,
              fullSelection: sel,
              hasConversationId: !!sel.conversationId,
              hasJid: !!sel.jid,
              hasLid: !!sel.lid
            });
            
            if (!sel.conversationId && !sel.jid && !sel.lid) {
              console.error('❌ [AtendimentoLiveLayout] ERRO: Seleção sem identificadores válidos!', {
                selection: sel,
                problema: 'Sem conversationId, jid ou lid'
              });
            }
            
            selectConversation(sel).catch(err => {
              console.error('❌ [AtendimentoLiveLayout] Erro ao selecionar conversa:', err);
            });
          }}
          onLoadMore={onLoadMore}
          hasMore={hasMore}
        />
      </div>

      {/* ===== ÁREA 2: Chat (mensageria completa) ===== */}
      <div className={`${styles.chatColumn} ${isLeadPanelOpen ? styles.chatColumnWithPanel : styles.chatColumnExpanded}`}>
        {liveSelection ? (
          // Permitir chat mesmo sem leadConversation (conversa pode existir apenas no WhatsApp API)
          leadConversation ? (
            <ChatArea
              liveSelection={liveSelection}
              conversationState={conversationState}
              conversationLoading={conversationLoading}
              leadConversation={leadConversation}
              canSendMessages={canSendMessages}
              isLeadAssigned={isLeadAssigned}
              isReleasing={isReleasing}
              isAdmin={isAdmin}
              userId={user?.id}
              endRef={endRef}
              onRefresh={() => {
                if (liveSelection) {
                  selectConversation(liveSelection).catch(err => {
                    console.error('Erro ao recarregar conversa:', err);
                  });
                }
              }}
              onClearCache={clearCacheAndReload}
              onLoadOlder={async () => { await loadOlder?.(); }}
              onLoadMore={async () => { await loadMore?.(); }} // 🆕 NOVO
              hasMoreMessages={hasMoreMessages} // 🆕 NOVO
              loadingMore={loadingMore} // 🆕 NOVO
              onViewMedia={handleOpenMedia}
              onMessageSent={handleMessageSent}
              onLeadAssigned={handleLeadAssigned}
              onReleaseLead={handleReleaseLead}
              onOpenTransferModal={() => leadConversation && handleOpenTransferModal(leadConversation)}
              isLeadPanelOpen={isLeadPanelOpen}
              onToggleLeadPanel={() => setIsLeadPanelOpen(!isLeadPanelOpen)}
            />
          ) : (
            // Chat sem leadConversation (modo simplificado - apenas mensagens)
            <ChatArea
              liveSelection={liveSelection}
              conversationState={conversationState}
              conversationLoading={conversationLoading}
              leadConversation={null}
              canSendMessages={true} // Permitir enviar mensagens mesmo sem leadConversation
              isLeadAssigned={false}
              isReleasing={false}
              isAdmin={isAdmin}
              userId={user?.id}
              endRef={endRef}
              onRefresh={() => {
                if (liveSelection) {
                  selectConversation(liveSelection).catch(err => {
                    console.error('Erro ao recarregar conversa:', err);
                  });
                }
              }}
              onClearCache={clearCacheAndReload}
              onLoadOlder={async () => { await loadOlder?.(); }}
              onLoadMore={async () => { await loadMore?.(); }}
              hasMoreMessages={hasMoreMessages}
              loadingMore={loadingMore}
              onViewMedia={handleOpenMedia}
              onMessageSent={handleMessageSent}
              onLeadAssigned={handleLeadAssigned}
              onReleaseLead={handleReleaseLead}
              onOpenTransferModal={() => {}}
              isLeadPanelOpen={isLeadPanelOpen}
              onToggleLeadPanel={() => setIsLeadPanelOpen(!isLeadPanelOpen)}
            />
          )
        ) : (
          <ChatColumnEmpty />
        )}
      </div>

      {/* ===== ÁREA 3: Detalhes do Lead (SIDEMENU DIREITO) ===== */}
      <div className={`${styles.leadPanel} ${isLeadPanelOpen ? styles.leadPanelOpen : styles.leadPanelClosed}`}>
        {leadConversation ? (
          <LeadArea conversation={leadConversation} />
        ) : (
          <EmptyLeadPanel />
        )}
      </div>

      {/* ===== MODAL: MÍDIA ===== */}
      <MediaModal
        modalState={mediaModal}
        onClose={handleCloseMedia}
        instance={activeInstance?.instance_name}
      />

      {/* ===== MODAL: TRANSFERÊNCIA ===== */}
      <TransferConversationModal
        isOpen={transferModal.isOpen}
        onClose={handleCloseTransferModal}
        conversationId={transferModal.conversationId}
        currentAssignedUserId={transferModal.currentAssignedUserId}
        clientName={transferModal.clientName}
      />
    </div>
  );
};
