import React, { useState } from 'react';
import {
  ChatHeader,
  MessageList,
  MessageSender,
} from '@/modules/plataforma/atendimento/_base/whatsapp-live';
import { AssignmentControls } from '../AssignmentControls';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';
import { auditFromConversationState } from '@/modules/plataforma/atendimento/_base/whatsapp-live/debug/auditMessageLoading';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { triggerConversationImport } from '@/modules/plataforma/atendimento/_base/services/n8nSetupService';

export interface ChatColumnContentProps {
  liveSelection: unknown;
  conversationState: unknown;
  conversationLoading: boolean;
  leadConversation: ChatConversation | null | undefined;
  canSendMessages: boolean;
  isLeadAssigned: boolean;
  isReleasing: boolean;
  isAdmin: boolean;
  userId?: string;
  endRef: React.RefObject<HTMLDivElement>;
  onRefresh: () => void;
  onClearCache: () => void;
  onLoadOlder: () => Promise<void>;
  onLoadMore?: () => Promise<void>; // 🆕 NOVO - botão "Carregar mais"
  onViewMedia: (url: string, type: string, fileName?: string) => void;
  onMessageSent: () => void;
  onLeadAssigned: () => void;
  onReleaseLead: () => void;
  onOpenTransferModal: () => void;
  hasMoreMessages?: boolean; // 🆕 NOVO
  loadingMore?: boolean; // 🆕 NOVO
  isLeadPanelOpen?: boolean; // 🆕 SIDEMENU
  onToggleLeadPanel?: () => void; // 🆕 SIDEMENU
}

export const ChatColumnContent: React.FC<ChatColumnContentProps> = ({
  liveSelection,
  conversationState,
  conversationLoading,
  leadConversation,
  canSendMessages,
  isLeadAssigned,
  isReleasing,
  isAdmin,
  userId,
  endRef,
  onRefresh,
  onClearCache,
  onLoadOlder,
  onLoadMore, // 🆕 NOVO
  onViewMedia,
  onMessageSent,
  onLeadAssigned,
  onReleaseLead,
  onOpenTransferModal,
  hasMoreMessages, // 🆕 NOVO
  loadingMore, // 🆕 NOVO
  isLeadPanelOpen, // 🆕 SIDEMENU
  onToggleLeadPanel, // 🆕 SIDEMENU
}) => {
  // Estado para controlar exibição de IDs de debug
  const [showDebugIds, setShowDebugIds] = useState(false);
  const [isImportingHistory, setIsImportingHistory] = useState(false);
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();

  // Log de aviso se não tiver leadConversation, mas CONTINUA renderizando
  if (!leadConversation) {
    console.log('⚠️ [ChatColumnContent] Renderizando modo "apenas chat" (leadConversation nulo)');
  }

  // 🔧 CORREÇÃO: Calcular loading de forma mais precisa
  // Verificar se há uma seleção ativa mas as mensagens ainda não foram carregadas
  const isActuallyLoading = React.useMemo(() => {
    // 🔧 CORREÇÃO CRÍTICA: Usar apenas conversationLoading como fonte de verdade
    // Se conversationLoading é false, significa que o carregamento foi concluído
    // (com sucesso ou erro), mesmo que não haja mensagens. Isso evita loading infinito.
    if (!conversationLoading) return false;
    
    // Se está explicitamente carregando, mostrar loading
    return true;
  }, [conversationLoading]);

  // 🔍 DEBUG: Log detalhado do estado das mensagens (movido para depois de isActuallyLoading)
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 [ChatColumnContent] Estado das mensagens:', {
        hasLiveSelection: !!liveSelection,
        liveSelectionJid: liveSelection?.jid,
        liveSelectionLid: liveSelection?.lid,
        conversationStateSelectedJid: conversationState?.selected?.jid,
        conversationStateSelectedLid: conversationState?.selected?.lid,
        messagesCount: conversationState?.messages?.length || 0,
        conversationLoading,
        isActuallyLoading,
        loadingOlder: conversationState?.loadingOlder,
        hasError: !!conversationState?.error,
        errorMessage: conversationState?.error,
        messagesIsArray: Array.isArray(conversationState?.messages),
        messagesType: typeof conversationState?.messages,
        firstMessage: conversationState?.messages?.[0] ? {
          msgId: conversationState.messages[0].msgId?.slice(-6),
          text: conversationState.messages[0].text?.substring(0, 30)
        } : null
      });
      
      // 🔍 DEBUG ADICIONAL: Avisar se está em loading infinito
      if (conversationLoading && !liveSelection) {
        console.warn('⚠️ [ChatColumnContent] Loading ativo mas sem seleção - possível problema');
      }
      
      if (conversationLoading && liveSelection && conversationState?.messages?.length === 0 && !conversationState?.error) {
        console.warn('⚠️ [ChatColumnContent] Loading ativo, seleção presente, mas sem mensagens e sem erro - possível loading infinito');
      }
    }
  }, [liveSelection, conversationState, conversationLoading, isActuallyLoading]);

  // 🔧 CORREÇÃO: Garantir que messages seja sempre um array válido
  const safeMessages = React.useMemo(() => {
    if (!conversationState?.messages) return [];
    if (!Array.isArray(conversationState.messages)) return [];
    return conversationState.messages;
  }, [conversationState?.messages]);

  // 🔍 AUDITORIA: Função para executar auditoria completa
  const handleRunAudit = React.useCallback(async () => {
    if (!liveSelection) {
      console.warn('⚠️ [Auditoria] Nenhuma conversa selecionada');
      return;
    }

    console.log('🔍 [Auditoria] Iniciando auditoria...', {
      conversationId: liveSelection.lid || liveSelection.conversationId,
      jid: liveSelection.jid,
      instance: liveSelection.instance
    });

    try {
      const report = await auditFromConversationState(
        liveSelection.lid || liveSelection.conversationId || '',
        liveSelection.jid,
        liveSelection.instance || ''
      );

      console.log('📊 [Auditoria] Relatório completo:', report);
      console.log('📊 [Auditoria] Resumo:', {
        passou: report.summary.passedSteps,
        falhou: report.summary.failedSteps,
        total: report.summary.totalSteps,
        issuesCriticos: report.summary.criticalIssues.length,
        avisos: report.summary.warnings.length
      });

      if (report.summary.criticalIssues.length > 0) {
        console.error('❌ [Auditoria] Issues críticos encontrados:', report.summary.criticalIssues);
      }

      if (report.summary.warnings.length > 0) {
        console.warn('⚠️ [Auditoria] Avisos:', report.summary.warnings);
      }

      // Exibir alerta visual com o resultado
      alert(`Auditoria concluída!\n\nPassou: ${report.summary.passedSteps}/${report.summary.totalSteps}\nIssues críticos: ${report.summary.criticalIssues.length}\nAvisos: ${report.summary.warnings.length}\n\nVerifique o console para detalhes.`);
    } catch (error: unknown) {
      console.error('❌ [Auditoria] Erro ao executar auditoria:', error);
      alert(`Erro ao executar auditoria: ${error.message}`);
    }
  }, [liveSelection]);

  // Handler para importar histórico
  const handleImportHistory = async () => {
    if (!liveSelection?.jid || !companyScope?.companyId) {
      toast({ 
        title: "Erro ao importar", 
        description: "Dados insuficientes (JID ou Empresa).", 
        variant: "destructive" 
      });
      return;
    }

    // Precisamos do ID da instância. Tentar obter de leadConversation
    const instanceId = leadConversation?.instance_id;
    
    if (!instanceId) {
      toast({ 
        title: "Erro ao importar", 
        description: "ID da instância não encontrado na conversa.", 
        variant: "destructive" 
      });
      return;
    }

    try {
      setIsImportingHistory(true);
      await triggerConversationImport(
        instanceId,
        companyScope.companyId,
        liveSelection.jid,
        userId || 'system'
      );
      
      toast({ 
        title: "Importação solicitada", 
        description: "O N8N está processando o histórico. As mensagens devem aparecer em breve." 
      });
      
      // Opcional: Recarregar mensagens após delay?
      setTimeout(() => {
        onRefresh();
      }, 3000);

    } catch (error: unknown) {
      console.error('Erro ao importar histórico:', error);
      toast({ 
        title: "Falha na solicitação", 
        description: error.message || "Erro desconhecido ao contatar N8N", 
        variant: "destructive" 
      });
    } finally {
      setIsImportingHistory(false);
    }
  };

  return (
    <>
      <ChatHeader
        selection={liveSelection}
        loading={conversationLoading}
        onRefresh={onRefresh}
        onClearCache={onClearCache}
        onRunAudit={handleRunAudit}
        showDebugIds={showDebugIds}
        onToggleDebugIds={() => setShowDebugIds(!showDebugIds)}
        isLeadPanelOpen={isLeadPanelOpen}
        onToggleLeadPanel={onToggleLeadPanel}
        hasLeadPanel={!!leadConversation}
      />

      <div className="flex-1 overflow-hidden">
        <MessageList
          ref={endRef}
          messages={safeMessages}
          loading={isActuallyLoading}
          onLoadOlder={async (beforeMs) => { await onLoadOlder(); }}
          loadingOlder={conversationState?.loadingOlder || false}
          onLoadMore={onLoadMore} // 🆕 NOVO
          loadingMore={loadingMore} // 🆕 NOVO
          hasMoreMessages={hasMoreMessages} // 🆕 NOVO
          onViewMedia={onViewMedia}
          showDebugIds={showDebugIds}
          className="h-full overflow-y-auto"
          
          // 🆕 Props de Importação
          isConversationSelected={!!liveSelection}
          onImportHistory={handleImportHistory}
          isImportingHistory={isImportingHistory}
        />
      </div>

      <div className="border-t bg-background">
        <div className="px-3 py-2">
          {canSendMessages ? (
            <div className="space-y-2">
              <AssignmentControls
                leadConversation={leadConversation}
                isLeadAssigned={isLeadAssigned}
                canSendMessages={canSendMessages}
                isReleasing={isReleasing}
                isAdmin={isAdmin}
                userId={userId}
                onLeadAssigned={onLeadAssigned}
                onReleaseLead={onReleaseLead}
                onOpenTransferModal={onOpenTransferModal}
              />
              <MessageSender
                selectedJid={liveSelection.jid}
                instance={liveSelection.instance}
                instanceId={leadConversation?.instance_id || undefined}
                onMessageSent={onMessageSent}
                className="p-0"
              />
            </div>
          ) : (
            <AssignmentControls
              leadConversation={leadConversation}
              isLeadAssigned={isLeadAssigned}
              canSendMessages={canSendMessages}
              isReleasing={isReleasing}
              isAdmin={isAdmin}
              userId={userId}
              onLeadAssigned={onLeadAssigned}
              onReleaseLead={onReleaseLead}
              onOpenTransferModal={onOpenTransferModal}
            />
          )}
        </div>
      </div>
    </>
  );
};


