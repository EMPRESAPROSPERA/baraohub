import React from 'react';
import {
  ChatHeader,
  MessageList,
  MessageSender,
} from '../../../../../whatsapp-live';
import { debug } from '@/core/modules/debug-control';
import { AssignmentControls } from '../AssignmentControls';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';

export interface ChatColumnContentProps {
  liveSelection: any;
  conversationState: any;
  conversationLoading: boolean;
  leadConversation: ChatConversation;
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
}) => {
  return (
    <>
      <ChatHeader
        selection={liveSelection}
        loading={conversationLoading}
        onRefresh={onRefresh}
        onClearCache={onClearCache}
      />

      <div className="flex-1 overflow-hidden">
        {/* DEBUG TEMPORÁRIO */}
        {(() => {
          debug.liveConversation('AtendimentoLiveLayout - Estado das mensagens:', {
            hasSelection: !!liveSelection,
            selectionJid: liveSelection?.jid,
            conversationStateMessages: conversationState.messages?.length || 0,
            conversationLoading,
            selectedConversationJid: conversationState.selected?.jid,
            sampleMessages: conversationState.messages?.slice(0, 3)?.map((m: any) => ({
              id: m.msgId?.slice(-6),
              text: m.text?.substring(0, 30),
              type: m.messageType
            }))
          });
          return null;
        })()}
        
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


