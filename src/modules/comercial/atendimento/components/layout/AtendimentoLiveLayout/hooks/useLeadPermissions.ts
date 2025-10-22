/**
 * Hook privado para gerenciar permissões do lead
 */
import { useMemo } from 'react';
import type { ChatConversation } from '@/modules/comercial/atendimento/types';

export const useLeadPermissions = (
  leadConversation: ChatConversation | null,
  userId?: string
) => {
  const canSendMessages = useMemo(() => {
    if (!leadConversation || !userId) return false;
    return leadConversation.conv_assigned_to === userId;
  }, [leadConversation, userId]);

  const isLeadAssigned = useMemo(() => {
    if (!leadConversation) return false;
    return !!leadConversation.conv_assigned_to;
  }, [leadConversation]);

  return {
    canSendMessages,
    isLeadAssigned,
  };
};


