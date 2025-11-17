/**
 * Hook para gerenciar modal de transferência
 */
import { useState, useCallback } from 'react';

interface TransferModalState {
  isOpen: boolean;
  conversationId: string;
  currentUserId: string;
  clientName: string;
}

export const useTransferModal = () => {
  const [transferModal, setTransferModal] = useState<TransferModalState>({
    isOpen: false,
    conversationId: '',
    currentUserId: '',
    clientName: ''
  });

  const openTransferModal = useCallback((
    conversationId: string,
    currentUserId: string,
    clientName: string
  ) => {
    setTransferModal({
      isOpen: true,
      conversationId,
      currentUserId,
      clientName
    });
  }, []);

  const closeTransferModal = useCallback(() => {
    setTransferModal(prev => ({ ...prev, isOpen: false }));
  }, []);

  return {
    transferModal,
    openTransferModal,
    closeTransferModal,
  };
};

