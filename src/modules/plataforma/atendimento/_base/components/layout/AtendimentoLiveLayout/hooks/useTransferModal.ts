/**
 * Hook privado para gerenciar modal de transferência
 */
import { useCallback, useState } from 'react';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';

interface TransferModalState {
  isOpen: boolean;
  conversationId: string;
  currentAssignedUserId: string;
  clientName: string;
}

export const useTransferModal = () => {
  const [transferModal, setTransferModal] = useState<TransferModalState>({
    isOpen: false,
    conversationId: '',
    currentAssignedUserId: '',
    clientName: '',
  });

  const handleOpenTransferModal = useCallback((conversation: ChatConversation) => {
    if (!conversation || !conversation.assigned_to) return;
    
    setTransferModal({
      isOpen: true,
      conversationId: conversation.id,
      currentAssignedUserId: conversation.assigned_to,
      clientName: conversation.client_name || conversation.wa_remote_jid || 'Cliente',
    });
  }, []);

  const handleCloseTransferModal = useCallback(() => {
    setTransferModal({
      isOpen: false,
      conversationId: '',
      currentAssignedUserId: '',
      clientName: '',
    });
  }, []);

  return {
    transferModal,
    handleOpenTransferModal,
    handleCloseTransferModal,
  };
};


