import React, { useState, useRef, useEffect } from "react";
import { clearAll } from "@/lib/idb";
import { useActiveInstance } from "@/services/api/evolution/contexts/ActiveInstanceContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Trash2, Play, Pause, Database } from "lucide-react";

// Importações do novo módulo WhatsApp Live
import {
  useLiveConversation,
  useLiveMessages,
  useChats,
  MediaModal,
  MessageList,
  MessageSender,
  ChatHeader,
  ConversationList
} from "@/modules/whatsapp-live";
import { 
  MediaModalState, 
  ConversationListItem, 
  ConversationSelection 
} from "@/modules/whatsapp-live/types";
import { 
  getDisplayName, 
  isGroupJid, 
  getLastMessage, 
  getUnreadCount,
  getMediaType 
} from "@/modules/whatsapp-live/utils";
import { MessageLoadingDebug } from "../components/debug/MessageLoadingDebug";

export default function LiveView() {
  // Hooks existentes
  const { 
    items, 
    pause, 
    resume, 
    isLoading, 
    connectionStatus, 
    stats, 
    isPaused,
    cleanOldMessages,
    getStorageInfo 
  } = useLiveMessages();
  
  const { activeInstance } = useActiveInstance();
  const instanceLoading = false; // Para manter compatibilidade
  const { chats } = useChats(activeInstance?.instance_name || '');
  
  // Hooks do novo módulo
  const {
    conversationState,
    selectConversation,
    clearConversation,
    scrollToBottom,
    isLoading: conversationLoading,
    hasMessages,
    selectedConversation
  } = useLiveConversation();

  // Estados locais
  const [userPaused, setUserPaused] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{messageCount: number; estimatedSizeMB: number} | null>(null);
  const [mediaModal, setMediaModal] = useState<MediaModalState>({
    isOpen: false,
    mediaUrl: '',
    mediaType: 'image'
  });

  // Ref para scroll
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Efeitos
  useEffect(() => {
    const loadStorageInfo = async () => {
      const info = await getStorageInfo();
      setStorageInfo(info);
    };
    loadStorageInfo();
  }, [getStorageInfo]);

  // Funções
  const handleTogglePause = () => {
    if (userPaused) {
      resume();
      setUserPaused(false);
    } else {
      pause();
      setUserPaused(true);
    }
  };

  const handleClearAll = async () => {
    if (confirm("Tem certeza? Isso irá remover TODAS as mensagens do cache local.")) {
      await clearAll();
      const info = await getStorageInfo();
      setStorageInfo(info);
      clearConversation();
    }
  };

  const handleCleanOld = async () => {
    await cleanOldMessages();
    const info = await getStorageInfo();
    setStorageInfo(info);
  };

  const handleOpenMedia = (url: string, type: string, fileName?: string) => {
    const mediaType = type as 'image' | 'video' | 'audio' | 'document';
    setMediaModal({
      isOpen: true,
      mediaUrl: url,
      mediaType,
      fileName
    });
  };

  const handleCloseMedia = () => {
    setMediaModal({
      isOpen: false,
      mediaUrl: '',
      mediaType: 'image'
    });
  };

  const handleSelectConversation = (selection: ConversationSelection) => {
    selectConversation(selection);
  };

  const handleMessageSent = () => {
    // Não recarregar toda a conversa; apenas rolar para o fim
    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    }, 300);
  };

  // Transformar chats em formato do módulo
  const conversationItems: ConversationListItem[] = chats.map(chat => {
    // Filtrar mensagens para este chat específico
    const chatMessages = items.filter(msg => msg.remoteJid === chat.remoteJid);
    
    // Última mensagem (preferir do backend; fallback para cache local)
    const backendLastText: string | undefined = chat.lastMessage || undefined;
    const backendLastTime: Date | undefined = chat.lastMessageTime ? new Date(chat.lastMessageTime) : undefined;
    const lastTextLocal = chatMessages
      .filter(msg => (msg.text && msg.text.trim().length > 0))
      .sort((a, b) => new Date(b.waTs).getTime() - new Date(a.waTs).getTime())[0]?.text;
    const lastTimeLocal = chatMessages.length > 0
      ? new Date(Math.max(...chatMessages.map(m => new Date(m.waTs).getTime())))
      : undefined;
    
    return {
      id: chat.remoteJid || chat.lid || `liveview-${Date.now()}-${Math.random()}`, // ID único obrigatório
      remoteJid: chat.remoteJid,
      lid: chat.lid,
      unreadCount: chat.unreadCount || 0,
      lastMessage: backendLastText ?? lastTextLocal ?? undefined,
      lastMessageTime: backendLastTime ?? lastTimeLocal ?? undefined,
      isGroup: isGroupJid(chat.remoteJid),
      name: chat.name || undefined,
      participantCount: chat.participantCount || undefined,
      profilePicUrl: chat.profilePicUrl || undefined,
    };
  });

  // Auto-scroll ao final sempre que as mensagens da conversa mudarem
  useEffect(() => {
    if (conversationState.messages.length > 0 && messagesEndRef.current) {
      const timer = setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [conversationState.messages]);

  // Estados de loading e erro
  if (instanceLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando instâncias...</p>
        </div>
      </div>
    );
  }

  if (!activeInstance) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">
            Nenhuma instância ativa
          </h2>
          <p className="text-gray-600 mb-4">
            Configure e ative uma instância do WhatsApp para usar o LiveView.
          </p>
          <Button onClick={() => window.location.reload()}>
            Atualizar Página
          </Button>
        </div>
      </div>
    );
  }

  return (
      <div className="flex h-screen bg-gray-100">
      {/* Sidebar esquerda */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Header da instância ativa */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">WA</span>
            </div>
            <div>
              <p className="font-medium text-sm">{activeInstance.instance_name}</p>
              <p className="text-xs text-gray-500">WhatsApp Live</p>
            </div>
          </div>
        </div>

        {/* Lista de conversas */}
        <div className="flex-1 overflow-hidden">
          <ConversationList
            conversations={conversationItems}
            selected={selectedConversation}
            onSelectConversation={handleSelectConversation}
            instance={activeInstance.instance_name}
            loading={isLoading}
            className="h-full overflow-y-auto"
          />
        </div>

        {/* Controles e estatísticas */}
        <div className="p-3 border-t border-gray-200 bg-gray-50 space-y-2">
          {/* Controles principais */}
          <div className="flex gap-2">
            <Button
              onClick={handleTogglePause}
              size="sm"
              variant={userPaused ? "default" : "outline"}
              className="flex-1"
            >
              {userPaused ? (
                <>
                  <Play className="w-4 h-4 mr-1" />
                  Retomar
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 mr-1" />
                  Pausar
                </>
              )}
            </Button>
            
            <Button
              onClick={handleCleanOld}
              size="sm"
              variant="outline"
              title="Limpar mensagens antigas"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            
            <Button
              onClick={handleClearAll}
              size="sm"
              variant="outline"
              title="Limpar tudo"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>

          {/* Status */}
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-2">
              <Badge variant={connectionStatus === 'connected' ? 'default' : 'destructive'}>
                {connectionStatus}
              </Badge>
              {userPaused && <Badge variant="secondary">PAUSADO</Badge>}
            </div>
            
            {storageInfo && (
              <div className="flex items-center gap-1">
                <Database className="w-3 h-3" />
                <span>{storageInfo.messageCount} msgs</span>
                <span>({storageInfo.estimatedSizeMB.toFixed(1)} MB)</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Área principal do chat */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            {/* Cabeçalho do chat */}
            <ChatHeader
              selection={selectedConversation}
              loading={conversationLoading}
              onRefresh={() => selectConversation(selectedConversation)}
            />

            {/* Lista de mensagens */}
            <div className="flex-1 overflow-hidden">
              <MessageList
                ref={messagesEndRef}
                messages={conversationState.messages}
                loading={conversationLoading}
                onViewMedia={handleOpenMedia}
                className="h-full overflow-y-auto"
              />
            </div>

            {/* Componente de envio */}
            {/* Área de envio fixa com layout aprimorado */}
            <div className="border-t bg-white">
              <div className="px-3 py-2">
                <MessageSender
                  selectedJid={selectedConversation.jid}
                  instance={selectedConversation.instance}
                  onMessageSent={handleMessageSent}
                  className="p-0"
                />
              </div>
            </div>
          </>
        ) : (
          /* Tela de boas-vindas */
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-gray-500">
              <div className="text-6xl mb-4">💬</div>
              <p className="text-lg font-medium">Bem-vindo ao WhatsApp Live</p>
              <p className="text-sm mt-2">
                Selecione uma conversa na barra lateral para começar
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Modal de mídia */}
      <MediaModal
        modalState={mediaModal}
        onClose={handleCloseMedia}
        instance={activeInstance?.instance_name}
      />

      {/* Debug component */}
      <MessageLoadingDebug />
    </div>
  );
}