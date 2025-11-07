/**
 * Hook privado para gerenciar estado local do chat
 */
import { useState, useEffect } from 'react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';

export const useChatState = (conversation: ChatConversation | null) => {
  const [message, setMessage] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCreateNegocioModalOpen, setIsCreateNegocioModalOpen] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isRetornarPosVendaModalOpen, setIsRetornarPosVendaModalOpen] = useState(false);
  const [isDireccionarCRMModalOpen, setIsDireccionarCRMModalOpen] = useState(false);
  const [conversationSummary, setConversationSummary] = useState(conversation?.conversation_summary || '');

  // Sincronizar summary quando conversation mudar
  useEffect(() => {
    if (conversation?.conversation_summary !== conversationSummary) {
      setConversationSummary(conversation?.conversation_summary || '');
    }
  }, [conversation?.conversation_summary, conversationSummary]);

  return {
    message,
    setMessage,
    isDeleting,
    setIsDeleting,
    isCreateNegocioModalOpen,
    setIsCreateNegocioModalOpen,
    attachments,
    setAttachments,
    isRetornarPosVendaModalOpen,
    setIsRetornarPosVendaModalOpen,
    isDireccionarCRMModalOpen,
    setIsDireccionarCRMModalOpen,
    conversationSummary,
    setConversationSummary,
  };
};


