import React from 'react';
import { useConversations } from '@/modules/plataforma/atendimento/_base/hooks/useConversations';
import { AtendimentoLiveLayout } from '@/modules/plataforma/atendimento/_base/components/layout/AtendimentoLiveLayout';
import { DebugLogControl } from '@/core/modules/debug-control/components/DebugLogControl';
import { useLogControl } from '@/core/modules/debug-control/hooks/useLogControl';

/**
 * AtendimentoLive - Página de Atendimento Live
 * 
 * Módulo de atendimento com mensageria WhatsApp Live
 * Layout com 3 colunas:
 * 1. Sidebar - Lista de conversas
 * 2. Lead Panel - Detalhes do lead
 * 3. Chat Column - Área de chat
 */
export default function AtendimentoLive() {
  const { data: allConversations = [], isLoading, refetch, loadMore, hasMore } = useConversations();
  const queueConversations = allConversations.filter(c => {
    const status = c.conv_status || c.status;
    // ✅ Status permitidos pela constraint: 'pending', 'active', 'resolved', 'archived'
    // Fila = status 'pending' (ou valores legados) E não atribuída
    return (status === 'pending' || status === 'active' || status === 'aberta' || status === 'aguardando' || status === 'open') && !(c.conv_assigned_to || c.assigned_to);
  });
  const activeConversations = allConversations.filter(c => {
    const status = c.conv_status || c.status;
    return (status === 'assigned' || status === 'atribuida' || status === 'ativa') && (c.conv_assigned_to || c.assigned_to);
  });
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
    <div className="h-[calc(100vh-7rem)] bg-background mx-4 mb-4 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border bg-card">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-foreground">
              Atendimento Live
            </h1>
            <p className="text-sm text-muted-foreground">
              Estrutura do atendimento com mensageria WhatsApp Live
            </p>
          </div>
          <DebugLogControl />
        </div>
      </div>
      
      {/* Content - Layout com 3 colunas */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-4xl animate-pulse mb-4">💬</div>
              <p className="text-muted-foreground">Carregando conversas...</p>
            </div>
          </div>
        ) : (
          <AtendimentoLiveLayout
            allConversations={allConversations}
            queueConversations={queueConversations}
            activeConversations={activeConversations}
            isLoading={isLoading}
            onRefreshQueue={() => {
              if (shouldLog('conversationDebugEnabled')) {
                console.log('🔄 [AtendimentoLive] Refresh de todas as conversas');
              }
              // Refetch de todas as listas para garantir sincronização completa
              refetchAll();
              refetchQueue();
              refetchActive();
            }}
            onLoadMore={loadMore}
            hasMore={hasMore}
          />
        )}
      </div>
    </div>
  );
}

