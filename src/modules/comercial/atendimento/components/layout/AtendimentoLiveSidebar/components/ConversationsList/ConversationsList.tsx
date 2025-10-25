import React from 'react';
import { Users } from 'lucide-react';
import type { ConversationSelection } from '../../../../whatsapp-live/types';
import type { ChatConversation } from '@/modules/comercial/atendimento/types';
import { ConversationItem } from '../ConversationItem';

interface LiveConversation {
  id?: string;
  lid?: string;
  remoteJid?: string;
  name?: string;
  lastMessage?: string;
  lastMessageTime?: Date;
  unreadCount?: number;
  tags?: string[];
  status?: string;
}

export interface ConversationsListProps {
  conversations: LiveConversation[];
  selected: ConversationSelection | null;
  onSelectConversation: (selection: ConversationSelection) => void;
  instance: string;
  loading?: boolean;
  conversationsByIdentifier: Map<string, ChatConversation>;
  className?: string;
}

export const ConversationsList = React.memo<ConversationsListProps>(({
  conversations,
  selected,
  onSelectConversation,
  instance,
  loading = false,
  conversationsByIdentifier,
  className = ""
}) => {
  if (loading && conversations.length === 0) {
    return (
      <div className={`conversation-list ${className}`}>
        <div className="space-y-2 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-center space-x-3 p-3">
                <div className="w-12 h-12 bg-muted dark:bg-muted/50 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-muted dark:bg-muted/50 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted dark:bg-muted/50 rounded w-1/2"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className={`conversation-list ${className}`}>
        <div className="p-8 text-center text-muted-foreground dark:text-muted-foreground/70">
          <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p className="font-medium">Nenhuma conversa encontrada</p>
          <p className="text-sm mt-1">As conversas aparecerão aqui quando disponíveis</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`conversation-list ${className}`}>
      <div className="space-y-1 p-2">
        {conversations.map((conversation) => (
          <ConversationItem
            key={`conversation-${conversation.id || conversation.remoteJid || conversation.lid}`}
            conversation={conversation}
            selected={selected}
            onSelectConversation={onSelectConversation}
            instance={instance}
            conversationsByIdentifier={conversationsByIdentifier}
          />
        ))}
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.loading === nextProps.loading &&
    prevProps.instance === nextProps.instance &&
    prevProps.className === nextProps.className &&
    prevProps.conversations.length === nextProps.conversations.length &&
    prevProps.selected?.jid === nextProps.selected?.jid &&
    prevProps.selected?.lid === nextProps.selected?.lid &&
    prevProps.conversations.every((conv, index) => {
      const nextConv = nextProps.conversations[index];
      return nextConv && (
        conv.id === nextConv.id &&
        conv.remoteJid === nextConv.remoteJid &&
        conv.lastMessage === nextConv.lastMessage &&
        conv.unreadCount === nextConv.unreadCount &&
        conv.lastMessageTime?.getTime() === nextConv.lastMessageTime?.getTime() &&
        (Array.isArray(conv.conv_tags) ? conv.conv_tags.join('|') : '') === (Array.isArray(nextConv.conv_tags) ? nextConv.conv_tags.join('|') : '') &&
        (conv.conv_status || '') === (nextConv.conv_status || '')
      );
    })
  );
});

ConversationsList.displayName = 'ConversationsList';


