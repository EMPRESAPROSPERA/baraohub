import React from 'react';
import { useConversations } from '@/modules/comercial/atendimento/hooks/useConversations';
import { AtendimentoLiveLayout } from '@/modules/comercial/atendimento/components/layout/AtendimentoLiveLayout';
import { DebugLogControl } from '@/core/debug-control/components/DebugLogControl';
import { useLogControl } from '@/core/debug-control/hooks/useLogControl';
import { StandardPage } from '@/core/page-system';

export default function AtendimentoLive() {
  const { data: allConversations = [], isLoading, refetch } = useConversations();
  const queueConversations = allConversations.filter(c => c.conv_status === 'pending');
  const activeConversations = allConversations.filter(c => c.conv_status === 'assigned');
  const { shouldLog } = useLogControl();
  
  const refetchAll = refetch;
  const refetchQueue = refetch;
  const refetchActive = refetch;

  if (shouldLog('conversationDebugEnabled')) {
    console.log('📊 [AtendimentoLive] Estatísticas de conversas:', {
      total: allConversations.length,
      fila: queueConversations.length,
      ativas: activeConversations.length,
      aiAtivas: allConversations.filter((c: any) => c.ai_active).length,
    });
  }

  return (
    <StandardPage
      header={{
        title: "Atendimento Live",
        description: "Estrutura do atendimento com mensageria WhatsApp Live",
        actions: <DebugLogControl />
      }}
      variant="live"
      content={{ 
        padding: false,
        className: "overflow-hidden min-h-0"
      }}
    >
      <div className="h-full w-full">
        <AtendimentoLiveLayout
          allConversations={allConversations}
          queueConversations={queueConversations}
          activeConversations={activeConversations}
          isLoading={isLoading}
          onRefreshQueue={() => {
            if (shouldLog('conversationDebugEnabled')) {
              console.log('🔄 [AtendimentoLive] refresh de todas as conversas');
            }
            // Refetch de todas as listas para garantir sincronização completa
            refetchAll();
            refetchQueue();
            refetchActive();
          }}
        />
      </div>
    </StandardPage>
  );
}



