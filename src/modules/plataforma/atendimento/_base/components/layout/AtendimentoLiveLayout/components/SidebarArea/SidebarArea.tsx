/**
 * SidebarArea - Wrapper para toda área da sidebar
 * Encapsula: Sidebar + Lista de Conversas + Filtros
 */

import React from 'react';
import { AtendimentoLiveSidebar } from '@/modules/plataforma/atendimento/_base/components/layout/AtendimentoLiveSidebar';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';

export interface SidebarAreaProps {
  instanceName: string;
  instanceId?: string;
  allConversations: ChatConversation[];
  queueConversations: ChatConversation[];
  activeConversations: ChatConversation[];
  selected: unknown;
  onSelectConversation: (conversation: unknown) => void;
  onLoadMore?: () => Promise<number | void>;
  hasMore?: () => Promise<boolean>;
}

/**
 * Componente que encapsula toda a área da sidebar
 * Melhora a hierarquia e organização do DOM
 */
export const SidebarArea: React.FC<SidebarAreaProps> = ({
  instanceName,
  instanceId,
  allConversations,
  queueConversations,
  activeConversations,
  selected,
  onSelectConversation,
  onLoadMore,
  hasMore
}) => {
  return (
    <div className="sidebar-area flex flex-col h-full w-full overflow-hidden bg-background border-r border-border">
      <AtendimentoLiveSidebar
        instanceName={instanceName}
        instanceId={instanceId}
        allConversations={allConversations}
        queueConversations={queueConversations}
        activeConversations={activeConversations}
        selected={selected}
        onSelectConversation={onSelectConversation}
        onLoadMore={onLoadMore}
        hasMore={hasMore}
      />
    </div>
  );
};

