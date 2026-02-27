import { useCallback, useMemo, useState } from 'react';
import { ConversationSelection, LiveConversationState } from '../whatsapp-live/types';
import { LiveMsg } from '../whatsapp-live/types/LiveMsg';
import { useChatwootMessages, useChatwootSender } from './useChatwoot';
import { ChatwootMessage } from '../services/ChatwootService';

// Adapter function
function chatwootToLiveMsg(cw: ChatwootMessage): LiveMsg {
    return {
        instance: 'chatwoot', // Fixed for now
        msgId: cw.id.toString(),
        remoteJid: null,
        conversationId: cw.conversation_id.toString(),
        direction: cw.message_type === 'incoming' ? 'in' : 'out',
        messageType: cw.content_type === 'image' ? 'image' : (cw.content_type === 'file' ? 'document' : 'text'),
        text: cw.content,
        mediaUrl: cw.attachments?.[0]?.data_url || null,
        waTs: new Date(cw.created_at * 1000).toISOString(),
        timestamp: cw.created_at * 1000,
        // Fill other required fields with defaults
        fileName: cw.attachments?.[0]?.data_url?.split('/').pop(),

    };
}

export function useLiveConversationChatwoot() {
    const [selected, setSelected] = useState<ConversationSelection | null>(null);
    
    // Derived ID from selection
    const conversationIdArg = useMemo(() => {
        if (!selected) return undefined;
        // Logic to extract ID: usually 'lid' or 'id' from selection
        return Number(selected.conversationId || selected.lid || selected.jid?.split(':')[1] || 0);
    }, [selected]);

    const { data: cwMessages, isLoading, refetch } = useChatwootMessages(conversationIdArg);
    const { mutateAsync: sendMessage } = useChatwootSender();

    const messages = useMemo(() => {
        if (!cwMessages) return [];
        return cwMessages.map(chatwootToLiveMsg);
    }, [cwMessages]);

    const conversationState: LiveConversationState = {
        messages,
        loading: isLoading,
        selected,
        hasMoreMessages: false // TODO: Implement logic if needed
    };

    const selectConversation = useCallback(async (selection: ConversationSelection) => {
        setSelected(selection);
        // React Query handles loading automatically when ID changes
    }, []);

    const clearConversation = useCallback(() => {
        setSelected(null);
    }, []);

    const loadOlder = useCallback(async () => {
        // Chatwoot API pagination could be implemented here
        console.log('loadOlder not implemented yet');
    }, []);

    const loadMore = useCallback(async () => {
         console.log('loadMore not implemented yet');
    }, []);
    
    const clearCacheAndReload = useCallback(async () => {
        await refetch();
    }, [refetch]);

    const addOptimisticMessage = useCallback((msg: LiveMsg) => {
        // React Query optimistic updates handled in hook, but if UI needs manual insert:
        // We could maintain local state, but usually RQ is enough.
    }, []);

    return {
        conversationState,
        selectConversation,
        clearConversation,
        loadOlder,
        loadMore,
        clearCacheAndReload,
        addOptimisticMessage,
        scrollToBottom: () => {}, // Handled by UI refs mostly
        isLoading,
        hasMessages: messages.length > 0,
        selectedConversation: selected,
        hasMoreMessages: false,
        loadingMore: false,
        loadConversation: async () => {} // Legacy
    };
}
