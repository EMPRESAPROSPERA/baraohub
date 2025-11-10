// @ts-nocheck
/**
 * ConversationChat - Componente Refatorado ✨
 * 
 * REFATORAÇÃO COMPLETA:
 * ❌ ANTES: 916 linhas monolíticas
 * ✅ DEPOIS: ~180 linhas (orquestrador) + subcomponentes modulares
 * 
 * Arquitetura:
 * ✅ Component Folder Pattern
 * ✅ Hooks privados (lógica de negócio)
 * ✅ Subcomponentes reutilizáveis
 * ✅ Utils organizados
 * ✅ CSS Module integrado
 * ✅ Totalmente testável
 */

import React, { useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { logCacheInvalidation } from '../utils/cacheInvalidation';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';
import { CreateNegocioForm } from '@/modules/crm/comercial/atendimento/components/business/CreateNegocioForm';
import { RetornarPosVendaModal } from '@/modules/crm/comercial/atendimento/components/modals/RetornarPosVendaModal';
import { DireccionarParaCRMModal } from '@/modules/crm/comercial/atendimento/components/modals/DireccionarParaCRMModal';
import { toast } from 'sonner';

// Subcomponentes PRIVADOS
import { EmptyState } from './components/EmptyState';
import { ChatHeader } from './components/ChatHeader';
import { SummaryField } from './components/SummaryField';
import { MessagesList } from './components/MessagesList';
import { MessageInput } from './components/MessageInput';
import { ActionButtons } from './components/ActionButtons';

// Hooks PRIVADOS
import { useChatState } from './hooks/useChatState';
import { useChatData } from './hooks/useChatData';
import { useMessageSender } from './hooks/useMessageSender';
import { useChatActions } from './hooks/useChatActions';
import { useFileAttachments } from './hooks/useFileAttachments';

// Utils PRIVADOS
import { getLeadId } from './utils/formatters';

// CSS Module
import styles from './ConversationChat.module.css';

export interface ConversationChatProps {
  conversation: ChatConversation | null;
  onConversationDeleted?: () => void;
}

/**
 * Componente de Chat para conversas
 * Gerencia mensagens, anexos e ações da conversa
 */
export const ConversationChat: React.FC<ConversationChatProps> = ({ 
  conversation, 
  onConversationDeleted 
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ===== ESTADO LOCAL (Hook) =====
  const {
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
  } = useChatState(conversation);

  // ===== DADOS (Hook) =====
  const {
    messages,
    isLoading,
    funnels,
    instanceConfig,
  } = useChatData(conversation);

  // ===== ANEXOS (Hook) =====
  const {
    handleFileSelect,
    handleRemoveAttachment,
    uploadAttachments,
  } = useFileAttachments();

  // ===== ENVIO DE MENSAGENS (Hook) =====
  const {
    handleSendMessage: sendMessage,
    sendMessageMutation,
  } = useMessageSender(conversation, instanceConfig);

  // ===== AÇÕES (Hook) =====
  const {
    handleSaveSummary: saveSummary,
    handleRefreshMessages,
    handleDeleteConversation: deleteConversation,
    updateSummaryMutation,
    isFetchingEvolution,
  } = useChatActions(conversation);

  // ===== EFEITOS =====
  useEffect(() => {
    logCacheInvalidation();
  }, [conversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ===== HANDLERS LOCAIS =====
  const handleSend = async () => {
    const uploaded = await uploadAttachments(attachments);
    await sendMessage(message, uploaded, setMessage, setAttachments);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleCreateNegocio = () => {
    if (!conversation) return;
    if (!funnels || funnels.length === 0) {
      toast.error('Nenhum funil encontrado. Crie um funil primeiro.');
      return;
    }
    setIsCreateNegocioModalOpen(true);
  };

  // ===== RENDER =====
  if (!conversation) {
    return <EmptyState />;
  }

  return (
    <div className={styles.container}>
      {/* ===== HEADER (Subcomponente) ===== */}
      <ChatHeader
        conversation={conversation}
        isDeleting={isDeleting}
        isFetchingEvolution={isFetchingEvolution}
        onRefresh={handleRefreshMessages}
        onDelete={() => deleteConversation(setIsDeleting, onConversationDeleted)}
        onRetornarPosVenda={() => setIsRetornarPosVendaModalOpen(true)}
        onDireccionarCRM={() => setIsDireccionarCRMModalOpen(true)}
      />

      {/* ===== CAMPO DE CONTEXTO (Subcomponente) ===== */}
      <SummaryField
        value={conversationSummary}
        onChange={setConversationSummary}
        onSave={() => saveSummary(conversationSummary)}
        isSaving={updateSummaryMutation.isPending}
      />

      {/* ===== CONTEÚDO PRINCIPAL ===== */}
      <div className={styles.content}>
        {/* ===== LISTA DE MENSAGENS (Subcomponente) ===== */}
        <MessagesList
          messages={messages}
          isLoading={isLoading}
          messagesEndRef={messagesEndRef}
        />

        {/* ===== CAMPO DE ENVIO (Subcomponente) ===== */}
        <div className={styles.inputArea}>
          {/* ===== BOTÕES DE AÇÃO (Subcomponente) ===== */}
          <ActionButtons
            conversationNumber={getLeadId(conversation.client_name, conversation.id)}
          />

          {/* ===== INPUT DE MENSAGEM (Subcomponente) ===== */}
          <MessageInput
            conversation={conversation}
            message={message}
            onMessageChange={setMessage}
            onSend={handleSend}
            onKeyPress={handleKeyPress}
            isSending={sendMessageMutation.isPending}
          />
        </div>
      </div>

      {/* ===== MODAL: CRIAR NEGÓCIO ===== */}
      <Dialog open={isCreateNegocioModalOpen} onOpenChange={setIsCreateNegocioModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Criar Negócio - {conversation.client_name}</DialogTitle>
          </DialogHeader>
          <CreateNegocioForm
            conversationId={conversation.id}
            onSuccess={() => {
              setIsCreateNegocioModalOpen(false);
              toast.success('Negócio criado e vinculado à conversa!');
            }}
            onCancel={() => setIsCreateNegocioModalOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* ===== MODAL: RETORNAR PÓS-VENDA ===== */}
      <RetornarPosVendaModal
        isOpen={isRetornarPosVendaModalOpen}
        onClose={() => setIsRetornarPosVendaModalOpen(false)}
        conversationId={conversation.id}
        clientName={conversation.client_name}
      />

      {/* ===== MODAL: DIRECIONAR CRM ===== */}
      <DireccionarParaCRMModal
        conversation={conversation}
        isOpen={isDireccionarCRMModalOpen}
        onClose={() => setIsDireccionarCRMModalOpen(false)}
        onSuccess={() => {
          setIsDireccionarCRMModalOpen(false);
          toast.success('Conversa direcionada para CRM!');
        }}
      />
    </div>
  );
};


