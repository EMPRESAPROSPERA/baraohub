/**
 * Hook para paginação de conversas com carregamento incremental
 */

import { usePaginatedData } from './usePaginatedData';
import type { ChatConversation } from './useConversations';

export interface ConversationFilters {
  status?: string;
  assigned_to?: string;
  wa_instance_name?: string;
  search?: string;
}

export const usePaginatedConversations = (filters: ConversationFilters = {}) => {
  const { search, ...otherFilters } = filters;
  
  return usePaginatedData<ChatConversation>({
    queryKey: ['conversations-paginated'],
    tableName: 'chat_conversations',
    select: `
      *,
      assigned_to_profile:profiles!assigned_to(
        id,
        first_name,
        last_name
      )
    `,
    filters: otherFilters,
    search,
    searchColumns: ['client_name', 'client_phone', 'last_message'],
    orderBy: { column: 'last_message_at', ascending: false },
    pageSize: 20,
  });
};

export const usePaginatedActiveConversations = () => {
  return usePaginatedConversations({
    status: 'assigned'
  });
};

export const usePaginatedQueueConversations = () => {
  return usePaginatedData<ChatConversation>({
    queryKey: ['queue-conversations-paginated'],
    tableName: 'chat_conversations',
    select: '*',
    filters: {
      status: 'pending',
      assigned_to: null
    },
    orderBy: { column: 'created_at', ascending: true },
    pageSize: 15,
  });
};