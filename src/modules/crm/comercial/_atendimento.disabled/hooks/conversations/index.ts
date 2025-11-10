// Re-export all conversation hooks and types
export * from './types';
export * from './useConversationsList';
export * from './useConversationMessages';
export * from './useConversationActions';
export * from './useCRMConversations';
export * from './usePosVendaConversations';

// Legacy export for backward compatibility
export {
  useAllConversations,
  useQueueConversations,
  useActiveConversations
} from './useConversationsList';

export { useConversationMessages } from './useConversationMessages';

export {
  useAssignConversation,
  useSendMessage,
  useTransferConversation
} from './useConversationActions';

export { useCRMConversations } from './useCRMConversations';
export { usePosVendaConversations } from './usePosVendaConversations';