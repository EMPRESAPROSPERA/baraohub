import { useMemo } from 'react';
import { useChatwootConversations } from './useChatwoot';
import { ConversationListItem } from '../whatsapp-live/types';

export function useChatsChatwoot() {
  const { data: conversations, isLoading, error, refetch } = useChatwootConversations('all');

  const chats = useMemo<ConversationListItem[]>(() => {
    if (!conversations) return [];

    return conversations.map(c => {
      // Logic to resolve name and last message
      const lastMsg = c.messages?.[c.messages.length - 1];
      
      return {
        id: c.id.toString(), // Use Chatwoot ID as String
        // remoteJid is tricky. Use a placeholder or mapping.
        // If we want to support WhatsApp, we might need the phone number here if available.
        remoteJid: `chatwoot:${c.id}`,
        lid: c.id.toString(),
        name: c.meta.sender.name || c.contact.name || 'Sem nome',
        pushName: c.meta.sender.name,
        unreadCount: c.unread_count,
        lastMessage: lastMsg?.content || '',
        lastMessageTime: new Date(c.timestamp * 1000),
        isGroup: false,
        profilePicUrl: c.meta.sender.thumbnail || c.contact.thumbnail,
        // Chatwoot specific fields could be added if interface allowed
        // But for compatibility we map to existing fields
      };
    });
  }, [conversations]);

  return {
    chats,
    loading: isLoading,
    error: error ? String(error) : null,
    refetch,
    debugInfo: {}
  };
}
