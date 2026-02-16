import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CommunicationProviderManager } from '../services/CommunicationProviderManager';
import { ChatwootService } from '../services/ChatwootService';

export function useChatwootClient() {
    const { data: scope } = useCompanyScope();
    const companyId = scope.companyId;

    const query = useQuery({
        queryKey: ['chatwoot-client', companyId],
        queryFn: async () => {
            if (!companyId) return null;
            const config = await CommunicationProviderManager.getChatwootConfig(companyId);
            if (!config) return null;
            return new ChatwootService(config);
        },
        enabled: !!companyId,
        staleTime: 10 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
    });

    return {
        client: query.data,
        isLoading: query.isLoading,
        error: query.error
    };
}

export function useChatwootConversations(status: 'open' | 'resolved' | 'all' = 'open') {
    const { client, isLoading: isClientLoading } = useChatwootClient();
    
    return useQuery({
        queryKey: ['chatwoot-conversations', client?.config?.account_id, status],
        queryFn: async () => {
            if (!client) return [];
            return await client.getConversations(status);
        },
        enabled: !!client,
        refetchInterval: 10000, // Poll every 10s until we have real sockets
    });
}

export function useChatwootMessages(conversationId?: number) {
    const { client } = useChatwootClient();

    return useQuery({
        queryKey: ['chatwoot-messages', client?.config?.account_id, conversationId],
        queryFn: async () => {
            if (!client || !conversationId) return [];
            return await client.getMessages(conversationId);
        },
        enabled: !!client && !!conversationId,
        refetchInterval: 5000, // Poll faster for messages
    });
}

export function useChatwootSender() {
    const { client } = useChatwootClient();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (vars: { conversationId: number, content: string }) => {
            if (!client) throw new Error("Chatwoot Client not ready");
            return await client.sendMessage(vars.conversationId, vars.content);
        },
        onSuccess: (_, vars) => {
            queryClient.invalidateQueries({
                queryKey: ['chatwoot-messages', client?.config?.account_id, vars.conversationId]
            });
        }
    });
}
