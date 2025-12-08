import React, { useState } from 'react';
import {
  ChatHeader,
  MessageList,
  MessageSender,
} from '@/modules/plataforma/atendimento/_base/whatsapp-live';
import { AssignmentControls } from '../AssignmentControls';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';

export interface ChatColumnContentProps {
  liveSelection: any;
  conversationState: any;
  conversationLoading: boolean;
  leadConversation: ChatConversation | null | undefined;
  canSendMessages: boolean;
  isLeadAssigned: boolean;
  isReleasing: boolean;
  isAdmin: boolean;
  userId?: string;
  endRef: React.RefObject<HTMLDivElement>;
  onRefresh: () => void;
  onClearCache: () => void;
  onLoadOlder: () => Promise<void>;
  onLoadMore?: () => Promise<void>; // 🆕 NOVO - botão "Carregar mais"
  onViewMedia: (url: string, type: string, fileName?: string) => void;
  onMessageSent: () => void;
  onLeadAssigned: () => void;
  onReleaseLead: () => void;
  onOpenTransferModal: () => void;
  hasMoreMessages?: boolean; // 🆕 NOVO
  loadingMore?: boolean; // 🆕 NOVO
  isLeadPanelOpen?: boolean; // 🆕 SIDEMENU
  onToggleLeadPanel?: () => void; // 🆕 SIDEMENU
}

export const ChatColumnContent: React.FC<ChatColumnContentProps> = ({
  liveSelection,
  conversationState,
  conversationLoading,
  leadConversation,
  canSendMessages,
  isLeadAssigned,
  isReleasing,
  isAdmin,
  userId,
  endRef,
  onRefresh,
  onClearCache,
  onLoadOlder,
  onLoadMore, // 🆕 NOVO
  onViewMedia,
  onMessageSent,
  onLeadAssigned,
  onReleaseLead,
  onOpenTransferModal,
  hasMoreMessages, // 🆕 NOVO
  loadingMore, // 🆕 NOVO
  isLeadPanelOpen, // 🆕 SIDEMENU
  onToggleLeadPanel, // 🆕 SIDEMENU
}) => {
  // Estado para controlar exibição de IDs de debug
  const [showDebugIds, setShowDebugIds] = useState(false);

  // Log de aviso se não tiver leadConversation, mas CONTINUA renderizando
  if (!leadConversation) {
    console.log('⚠️ [ChatColumnContent] Renderizando modo "apenas chat" (leadConversation nulo)');
  }

  return (
    <>
      <ChatHeader
        selection={liveSelection}
        loading={conversationLoading}
        onRefresh={onRefresh}
        onClearCache={onClearCache}
        showDebugIds={showDebugIds}
        onToggleDebugIds={() => setShowDebugIds(!showDebugIds)}
        isLeadPanelOpen={isLeadPanelOpen}
        onToggleLeadPanel={onToggleLeadPanel}
        hasLeadPanel={!!leadConversation}
      />

      <div className="flex-1 overflow-hidden">
        <MessageList
          ref={endRef}
          messages={conversationState.messages}
          loading={conversationLoading || (!!liveSelection && conversationState.selected?.jid !== liveSelection.jid)}
          onLoadOlder={async (beforeMs) => { await onLoadOlder(); }}
          loadingOlder={conversationState.loadingOlder}
          onLoadMore={onLoadMore} // 🆕 NOVO
          loadingMore={loadingMore} // 🆕 NOVO
          hasMoreMessages={hasMoreMessages} // 🆕 NOVO
          onViewMedia={onViewMedia}
          showDebugIds={showDebugIds}
          className="h-full overflow-y-auto"
        />
      </div>

      <div className="border-t bg-background">
        <div className="px-3 py-2">
          {canSendMessages ? (
            <div className="space-y-2">
              <AssignmentControls
                leadConversation={leadConversation}
                isLeadAssigned={isLeadAssigned}
                canSendMessages={canSendMessages}
                isReleasing={isReleasing}
                isAdmin={isAdmin}
                userId={userId}
                onLeadAssigned={onLeadAssigned}
                onReleaseLead={onReleaseLead}
                onOpenTransferModal={onOpenTransferModal}
              />
              <MessageSender
                selectedJid={liveSelection.jid}
                instance={liveSelection.instance}
                onMessageSent={onMessageSent}
                className="p-0"
              />
            </div>
          ) : (
            <AssignmentControls
              leadConversation={leadConversation}
              isLeadAssigned={isLeadAssigned}
              canSendMessages={canSendMessages}
              isReleasing={isReleasing}
              isAdmin={isAdmin}
              userId={userId}
              onLeadAssigned={onLeadAssigned}
              onReleaseLead={onReleaseLead}
              onOpenTransferModal={onOpenTransferModal}
            />
          )}
        </div>
      </div>
    </>
  );
};


