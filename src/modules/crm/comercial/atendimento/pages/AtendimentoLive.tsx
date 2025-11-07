import React from 'react';
import { useConversations } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { AtendimentoLiveLayout } from '@/modules/crm/comercial/atendimento/components/layout/AtendimentoLiveLayout';
import { DebugLogControl } from '@/core/modules/debug-control/components/DebugLogControl';
import { useLogControl } from '@/core/modules/debug-control/hooks/useLogControl';

export default function AtendimentoLive() {
  const { data: allConversations = [], isLoading, refetch } = useConversations();
  const queueConversations = allConversations.filter(c => c.conv_status === 'pending');
  const activeConversations = allConversations.filter(c => c.conv_status === 'assigned');
  const { shouldLog } = useLogControl();
  
  const refetchAll = refetch;
  const refetchQueue = refetch;
  const refetchActive = refetch;

  if (shouldLog('conversationDebugEnabled')) {
    console.log('?? [AtendimentoLive] Estat�sticas de conversas:', {
      total: allConversations.length,
      fila: queueConversations.length,
      ativas: activeConversations.length,
      aiAtivas: allConversations.filter((c: any) => c.ai_active).length,
    });
  }

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Atendimento Live
            </h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              Estrutura do atendimento com mensageria WhatsApp Live
            </p>
          </div>
          <DebugLogControl />
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <AtendimentoLiveLayout
          allConversations={allConversations}
          queueConversations={queueConversations}
          activeConversations={activeConversations}
          isLoading={isLoading}
          onRefreshQueue={() => {
            if (shouldLog('conversationDebugEnabled')) {
              console.log('?? [AtendimentoLive] refresh de todas as conversas');
            }
            // Refetch de todas as listas para garantir sincroniza��o completa
            refetchAll();
            refetchQueue();
            refetchActive();
          }}
        />
      </div>
    </div>
  );
}



