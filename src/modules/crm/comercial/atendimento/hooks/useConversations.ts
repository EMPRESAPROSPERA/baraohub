// STUB: Módulo atendimento isolado temporariamente
export type ChatConversation = any;

export function useConversations() {
  return { conversations: [], isLoading: false };
}

export function useCloseConversation() {
  return { mutate: () => {}, isLoading: false };
}

export function useMoveConversationToCRM() {
  return { mutate: () => {}, isLoading: false };
}

export function useAssignConversation() {
  return { mutate: () => {}, isLoading: false };
}

export default useConversations;