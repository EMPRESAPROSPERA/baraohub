import { create } from 'zustand';
import { ChatConversation } from '../types';

interface ConversationState {
  selectedConversation: ChatConversation | null;
  conversations: ChatConversation[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  setSelectedConversation: (conversation: ChatConversation | null) => void;
  setConversations: (conversations: ChatConversation[]) => void;
  addConversation: (conversation: ChatConversation) => void;
  updateConversation: (id: string, updates: Partial<ChatConversation>) => void;
  removeConversation: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
}

export const useConversationStore = create<ConversationState>((set, get) => ({
  selectedConversation: null,
  conversations: [],
  isLoading: false,
  error: null,

  setSelectedConversation: (conversation) => {
    set({ selectedConversation: conversation });
  },

  setConversations: (conversations) => {
    set({ conversations });
  },

  addConversation: (conversation) => {
    set((state) => ({
      conversations: [conversation, ...state.conversations]
    }));
  },

  updateConversation: (id, updates) => {
    set((state) => ({
      conversations: state.conversations.map((conv) =>
        conv.id === id ? { ...conv, ...updates } : conv
      ),
      selectedConversation: state.selectedConversation?.id === id
        ? { ...state.selectedConversation, ...updates }
        : state.selectedConversation
    }));
  },

  removeConversation: (id) => {
    set((state) => ({
      conversations: state.conversations.filter((conv) => conv.id !== id),
      selectedConversation: state.selectedConversation?.id === id
        ? null
        : state.selectedConversation
    }));
  },

  setLoading: (loading) => {
    set({ isLoading: loading });
  },

  setError: (error) => {
    set({ error });
  },

  clearError: () => {
    set({ error: null });
  },
}));
