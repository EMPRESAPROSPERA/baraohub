/**
 * LeadArea - Wrapper para toda área de detalhes do lead
 * Encapsula: LeadDetailsPanel com todas suas tabs e seções
 */

import React from 'react';
import { LeadDetailsPanel } from '@/modules/plataforma/atendimento/_base/components/business/LeadDetailsPanel';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';

export interface LeadAreaProps {
  conversation: ChatConversation;
  onCreateNegocio?: () => void;
}

/**
 * Componente que encapsula toda a área de detalhes do lead
 * Melhora a hierarquia e organização do DOM
 */
export const LeadArea: React.FC<LeadAreaProps> = ({
  conversation,
  onCreateNegocio
}) => {
  return (
    <div className="lead-area flex flex-col h-full w-full overflow-hidden bg-background">
      <LeadDetailsPanel 
        conversation={conversation}
        onCreateNegocio={onCreateNegocio}
      />
    </div>
  );
};

