import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  chatView: 'list' | 'chat';
  selectedTab: 'queue' | 'active' | 'all' | 'crm' | 'pos-venda';
  showTransferModal: boolean;
  showCreateDealModal: boolean;
  showRetornarPosVendaModal: boolean;
  showDireccionarCRMModal: boolean;
  
  // Actions
  setSidebarOpen: (open: boolean) => void;
  setChatView: (view: 'list' | 'chat') => void;
  setSelectedTab: (tab: 'queue' | 'active' | 'all' | 'crm' | 'pos-venda') => void;
  setShowTransferModal: (show: boolean) => void;
  setShowCreateDealModal: (show: boolean) => void;
  setShowRetornarPosVendaModal: (show: boolean) => void;
  setShowDireccionarCRMModal: (show: boolean) => void;
  resetUI: () => void;
}

const initialState = {
  sidebarOpen: true,
  chatView: 'list' as const,
  selectedTab: 'queue' as const,
  showTransferModal: false,
  showCreateDealModal: false,
  showRetornarPosVendaModal: false,
  showDireccionarCRMModal: false,
};

export const useUIStore = create<UIState>((set) => ({
  ...initialState,

  setSidebarOpen: (open) => {
    set({ sidebarOpen: open });
  },

  setChatView: (view) => {
    set({ chatView: view });
  },

  setSelectedTab: (tab) => {
    set({ selectedTab: tab });
  },

  setShowTransferModal: (show) => {
    set({ showTransferModal: show });
  },

  setShowCreateDealModal: (show) => {
    set({ showCreateDealModal: show });
  },

  setShowRetornarPosVendaModal: (show) => {
    set({ showRetornarPosVendaModal: show });
  },

  setShowDireccionarCRMModal: (show) => {
    set({ showDireccionarCRMModal: show });
  },

  resetUI: () => {
    set(initialState);
  },
}));
