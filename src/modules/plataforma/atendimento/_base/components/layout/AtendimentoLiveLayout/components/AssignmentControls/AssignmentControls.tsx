import React from 'react';
import { Button } from "@/core/ui/library/button";
import { ArrowRight, UserX, Loader2 } from 'lucide-react';
import { LeadAssignmentButton } from '@/modules/plataforma/atendimento/_base/components/business/LeadAssignmentButton';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';

export interface AssignmentControlsProps {
  leadConversation: ChatConversation | null | undefined;
  isLeadAssigned: boolean;
  canSendMessages: boolean;
  isReleasing: boolean;
  isAdmin: boolean;
  userId?: string;
  onLeadAssigned: () => void;
  onReleaseLead: () => void;
  onOpenTransferModal: () => void;
}

export const AssignmentControls: React.FC<AssignmentControlsProps> = ({
  leadConversation,
  isLeadAssigned,
  canSendMessages,
  isReleasing,
  isAdmin,
  userId,
  onLeadAssigned,
  onReleaseLead,
  onOpenTransferModal,
}) => {
  // Validação de segurança
  if (!leadConversation) {
    console.warn('⚠️ [AssignmentControls] leadConversation é null/undefined');
    return null;
  }

  if (canSendMessages) {
    // Usuário pode enviar mensagens - mostrar botões inline
    if (isLeadAssigned && leadConversation && (leadConversation.conv_assigned_to === userId || isAdmin)) {
      return (
        <div className="flex justify-end gap-2 mb-2">
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenTransferModal}
              className="text-xs w-[110px] h-8"
            >
              <ArrowRight className="h-3 w-3 mr-1" />
              Transferir
            </Button>
          )}
          
          {leadConversation && (leadConversation.conv_assigned_to === userId || isAdmin) && (
            <Button
              onClick={onReleaseLead}
              size="sm"
              disabled={isReleasing}
              className="text-xs w-[110px] h-8"
            >
              {isReleasing ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <UserX className="h-3 w-3 mr-1" />
              )}
              Liberar
            </Button>
          )}
        </div>
      );
    }
    return null;
  }

  // Usuário precisa assumir o lead
  return (
    <div className="flex flex-col items-center justify-center py-2 space-y-2 bg-muted rounded-lg">
      <div className="text-center">
        <div className="text-lg mb-1">🔒</div>
        <h3 className="font-medium text-foreground text-sm mb-1">
          {isLeadAssigned ? 'Lead já atribuído' : 'Assumir atendimento'}
        </h3>
        <p className="text-xs text-muted-foreground mb-2">
          {isLeadAssigned
            ? 'Este lead já está sendo atendido por outro vendedor'
            : 'Você precisa assumir este lead para enviar mensagens'}
        </p>
      </div>
      
      {!isLeadAssigned && leadConversation && (
        <LeadAssignmentButton
          conversationId={leadConversation.id || leadConversation.wa_remote_lid || ''}
          clientPhone={leadConversation.wa_remote_jid || ''}
          leadId={leadConversation.crm_deal_id}
          isAssigned={isLeadAssigned}
          assignedTo={leadConversation.conv_assigned_to}
          className="px-4 py-2"
          onLeadAssigned={onLeadAssigned}
        />
      )}

      {isLeadAssigned && (
        <div className="flex gap-2 justify-center">
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenTransferModal}
              className="px-4 py-2 w-[120px] text-sm"
            >
              <ArrowRight className="h-3 w-3 mr-1" />
              Transferir
            </Button>
          )}
          
          {leadConversation && (leadConversation.conv_assigned_to === userId || isAdmin) && (
            <Button
              onClick={onReleaseLead}
              size="sm"
              disabled={isReleasing}
              className="px-4 py-2 w-[120px] text-sm"
            >
              {isReleasing ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <UserX className="h-3 w-3 mr-1" />
              )}
              Liberar
            </Button>
          )}
        </div>
      )}
    </div>
  );
};


