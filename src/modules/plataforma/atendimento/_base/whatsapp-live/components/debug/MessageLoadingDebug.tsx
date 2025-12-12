import React, { useEffect, useState } from 'react';
import { useLiveConversation } from '../../hooks/useLiveConversation';
import { LiveConversationService } from '../../services';

interface DebugInfo {
  conversationState: unknown;
  apiTest: unknown;
  cacheTest: unknown;
  selectedConversation: unknown;
}

export function MessageLoadingDebug() {
  const {
    conversationState,
    selectedConversation,
    isLoading,
    hasMessages
  } = useLiveConversation();

  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const updateDebugInfo = async () => {
      if (!selectedConversation) {
        setDebugInfo(null);
        return;
      }

      try {
        // Testar API diretamente
        let apiTest = null;
        try {
          const messages = await LiveConversationService.loadConversation(
            selectedConversation.instance,
            selectedConversation.jid || selectedConversation.lid || '',
            10
          );
          apiTest = {
            success: true,
            messageCount: messages.length,
            sampleMessages: messages.slice(0, 3).map(m => ({
              id: m.msgId?.slice(-6),
              text: m.text?.substring(0, 30),
              type: m.messageType
            }))
          };
        } catch (error: unknown) {
          apiTest = {
            success: false,
            error: error.message
          };
        }

        // Testar cache
        let cacheTest = null;
        try {
          const cached = await LiveConversationService.getCachedMessages(
            selectedConversation.jid || selectedConversation.lid || '',
            10,
            selectedConversation.instance
          );
          cacheTest = {
            success: true,
            messageCount: cached.length,
            sampleMessages: cached.slice(0, 3).map(m => ({
              id: m.msgId?.slice(-6),
              text: m.text?.substring(0, 30),
              type: m.messageType
            }))
          };
        } catch (error: unknown) {
          cacheTest = {
            success: false,
            error: error.message
          };
        }

        setDebugInfo({
          conversationState: {
            messagesCount: conversationState.messages.length,
            loading: conversationState.loading,
            hasSelected: !!conversationState.selected,
            selectedJid: conversationState.selected?.jid,
            selectedLid: conversationState.selected?.lid,
            selectedInstance: conversationState.selected?.instance
          },
          apiTest,
          cacheTest,
          selectedConversation
        });
      } catch (error) {
        console.error('Erro ao coletar debug info:', error);
      }
    };

    updateDebugInfo();
  }, [conversationState, selectedConversation]);

  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <button
        onClick={() => setIsVisible(!isVisible)}
        className="bg-blue-500 text-white px-3 py-2 rounded-lg text-sm font-mono"
      >
        🐛 Debug
      </button>

      {isVisible && (
        <div className="absolute bottom-12 right-0 bg-black text-white p-4 rounded-lg max-w-md max-h-96 overflow-auto text-xs font-mono">
          <h3 className="text-yellow-400 mb-2 font-bold">Message Loading Debug</h3>
          
          <div className="mb-3">
            <h4 className="text-green-400 mb-1">Estado da Conversa:</h4>
            <pre className="text-xs">
              {JSON.stringify(debugInfo?.conversationState, null, 2)}
            </pre>
          </div>

          <div className="mb-3">
            <h4 className="text-blue-400 mb-1">Teste API:</h4>
            <pre className="text-xs">
              {JSON.stringify(debugInfo?.apiTest, null, 2)}
            </pre>
          </div>

          <div className="mb-3">
            <h4 className="text-purple-400 mb-1">Teste Cache:</h4>
            <pre className="text-xs">
              {JSON.stringify(debugInfo?.cacheTest, null, 2)}
            </pre>
          </div>

          <div className="mb-3">
            <h4 className="text-orange-400 mb-1">Conversa Selecionada:</h4>
            <pre className="text-xs">
              {JSON.stringify(debugInfo?.selectedConversation, null, 2)}
            </pre>
          </div>

          <div className="text-xs text-gray-400">
            <p>Loading: {isLoading ? 'Sim' : 'Não'}</p>
            <p>Has Messages: {hasMessages ? 'Sim' : 'Não'}</p>
            <p>Messages Count: {conversationState.messages.length}</p>
          </div>
        </div>
      )}
    </div>
  );
}








