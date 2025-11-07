import React, { useState, useCallback, useRef, useEffect } from "react";
import { LiveMsg } from "@/modules/crm/comercial/atendimento/whatsapp-live/types/LiveMsg";
import { ConversationSelection, LiveConversationState } from "../types";
import { LiveConversationService, MediaDecryptionService } from "../services";
import { scheduleIdle } from "../utils/idle";
import { metricsFirstPaint, metricsRecordCacheHit, metricsRecordNetworkFetch, metricsStartSelection } from "../utils/metrics";
import { subscribeLive } from "../services/liveClient";
import { putMany } from "../services/idb";
import { compareIdentifiers, getBestIdentifier, generateLID, debugIdentifiers } from "../utils/identifierUtils";
import { debug } from '@/core/modules/debug-control';
import { 
  MESSAGES_PAGE_SIZE, 
  POLLING_INTERVAL, 
  POLLING_THRESHOLD,
  AUTO_SCROLL_DELAY,
  DUPLICATE_MESSAGE_THRESHOLD,
  AUTO_SYNC_INTERVAL
} from "../constants/pagination";
import { getMessageTimestampMs, MessageTimestamp } from "../types/message";

/**
 * Retorno do hook useLiveConversation
 * Hook para gerenciar estado e operações de conversas ao vivo
 */
interface UseLiveConversationReturn {
  /** Estado atual da conversa (mensagens, loading, selected, etc) */
  conversationState: LiveConversationState;
  
  // Ações de carregamento
  /** Carrega uma conversa específica por instância e JID */
  loadConversation: (instance: string, jid: string) => Promise<void>;
  /** Limpa a conversa atual do estado */
  clearConversation: () => void;
  /** Seleciona uma conversa para visualização */
  selectConversation: (selection: ConversationSelection) => void;
  /** Carrega mensagens mais antigas (scroll infinito - compatibilidade) */
  loadOlder: () => Promise<void>;
  /** Carrega próxima página de mensagens (botão "Carregar mais") */
  loadMore: () => Promise<void>;
  /** Limpa cache local e recarrega conversa do servidor */
  clearCacheAndReload: () => Promise<void>;
  /** Adiciona mensagem otimista (enviada localmente) ao estado */
  addOptimisticMessage: (message: LiveMsg) => void;
  
  // Utilidades
  /** Scrola para o final da lista de mensagens */
  scrollToBottom: () => void;
  
  // Estados derivados
  /** Se está carregando mensagens iniciais */
  isLoading: boolean;
  /** Se há mensagens na conversa atual */
  hasMessages: boolean;
  /** Conversa atualmente selecionada */
  selectedConversation: ConversationSelection | null;
  /** Se há mais mensagens antigas disponíveis para carregar */
  hasMoreMessages: boolean;
  /** Se está carregando mais mensagens (loading do botão) */
  loadingMore: boolean;
}

export function useLiveConversation(): UseLiveConversationReturn {
  // Estados
  const [conversationState, setConversationState] = useState<LiveConversationState>({
    messages: [],
    loading: false,
    selected: null,
    hasMoreMessages: false
  });

  // Ref para scroll automático
  const messagesEndRef = useRef<HTMLDivElement>(null);
  // Guards para evitar race conditions ao alternar rapidamente
  const currentSelectionKeyRef = useRef<string | null>(null);
  const currentLoadKeyRef = useRef<string | null>(null);
  // Realtime subscription cleanup
  const unsubscribeRef = useRef<(() => void) | null>(null);

  /**
   * Função para scroll automático
   */
  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ 
        behavior: 'smooth',
        block: 'end' 
      });
    }
  }, []);

  /**
   * Auto-scroll quando mensagens mudam
   * 🔧 FIX: Usar length ao invés de array completo para evitar loop
   */
  useEffect(() => {
    if (conversationState.messages.length > 0) {
      // Delay pequeno para garantir que o DOM foi atualizado
      setTimeout(scrollToBottom, 100);
    }
  }, [conversationState.messages.length, scrollToBottom]);

  /**
   * ⚡ POLLING INTELIGENTE: Verifica por novas mensagens periodicamente
   * como fallback caso o realtime falhe
   * 🔧 FIX: Usar ref para acessar mensagens sem causar re-render
   */
  const messagesRef = useRef<LiveMsg[]>([]);
  useEffect(() => {
    messagesRef.current = conversationState.messages;
  }, [conversationState.messages]);
  
  useEffect(() => {
    if (!conversationState.selected?.jid) return;
    
    const pollInterval = POLLING_INTERVAL;
    const selectedJid = conversationState.selected.jid;
    const selectedInstance = conversationState.selected.instance;
    
    const intervalId = setInterval(async () => {
      // Só faz polling se não teve atividade realtime recente
      const now = Date.now();
      const currentMessages = messagesRef.current;
      const lastMessage = currentMessages[currentMessages.length - 1];
      const lastMessageTime = lastMessage ? new Date(lastMessage.waTs || lastMessage.timestamp || 0).getTime() : 0;
      
      // Se a última mensagem foi há mais do que o threshold, verificar por novas
      if (now - lastMessageTime > POLLING_THRESHOLD) {
        try {
          const newer = await LiveConversationService.loadNewerMessages(
            selectedJid, 
            lastMessageTime,
            10, // máximo 10 mensagens
            selectedInstance
          );
          
          if (newer.length > 0) {
            debug.liveConversation('🔄 Polling encontrou novas mensagens:', {
              count: newer.length,
              jid: selectedJid
            });
            
            setConversationState(prev => ({
              ...prev,
              messages: [...prev.messages, ...newer].sort((a, b) => 
                new Date(a.waTs || a.timestamp || 0).getTime() - new Date(b.waTs || b.timestamp || 0).getTime()
              )
            }));
          }
        } catch (error) {
          // Falha silenciosa no polling
          debug.liveConversation('⚠️ Erro no polling de novas mensagens:', { error });
        }
      }
    }, pollInterval);
    
    return () => clearInterval(intervalId);
  }, [conversationState.selected?.jid, conversationState.selected?.instance]);

  /**
   * Setup realtime subscription for selected conversation
   */
  useEffect(() => {
    const selected = conversationState.selected;
    if (!selected?.jid) {
      // Clean up subscription when no conversation selected
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
      return;
    }

    debug.realtime('Setting up realtime for conversation', { 
      lid: selected.lid, 
      jid: selected.jid,
      primaryId: getBestIdentifier(selected.lid, selected.jid)
    });
    
    // Subscribe to live messages for this conversation
    const unsubscribe = subscribeLive((msg: LiveMsg) => {
      // ✅ MELHOR DEBUG: Log detalhado de todas as mensagens recebidas
      debug.realtime('🔔 MENSAGEM REALTIME RECEBIDA:', {
        msgId: msg.msgId?.slice(-6),
        remoteLid: msg.remoteLid?.substring(0, 20),
        remoteJid: msg.remoteJid?.substring(0, 20),
        selectedLid: selected.lid?.substring(0, 20),
        selectedJid: selected.jid?.substring(0, 20),
        direction: msg.direction,
        messageType: msg.messageType,
        text: msg.text?.substring(0, 50),
        timestamp: msg.waTs
      });
      
      // ✅ NOVO FILTRO: usar LID primeiro, JID como fallback com comparação robusta
      const msgIdentifier = getBestIdentifier(msg.remoteLid, msg.remoteJid);
      const selectedIdentifier = getBestIdentifier(selected.lid, selected.jid);
      
      if (!compareIdentifiers(msgIdentifier, selectedIdentifier)) {
        // Debug SEMPRE para troubleshooting de filtros
        const debugInfo = debugIdentifiers(msgIdentifier, selectedIdentifier);
        debug.realtime('🚫 MENSAGEM FILTRADA (não é da conversa atual):', {
          msgId: msg.msgId?.slice(-6),
          reason: 'Identificador não confere',
          debugInfo,
          msgFrom: msgIdentifier?.substring(0, 20),
          expectedFor: selectedIdentifier?.substring(0, 20)
        });
        return;
      }

      debug.realtime('✅ MENSAGEM ACEITA para conversa atual:', {
        msgId: msg.msgId?.slice(-6),
        remoteLid: msg.remoteLid,
        remoteJid: msg.remoteJid,
        selectedLid: selected.lid,
        selectedJid: selected.jid,
        text: msg.text?.substring(0, 30)
      });

      // Deduplicate and append to current messages
      setConversationState(prev => {
        // ✅ MELHOR DEDUPLICAÇÃO: Verificar múltiplos critérios
        const exists = prev.messages.some(existing => {
          // Critério 1: msgId idêntico (mais confiável)
          if (existing.msgId && msg.msgId && existing.msgId === msg.msgId) {
            return true;
          }
          
          // Critério 2: timestamp + texto idênticos (para mensagens sem msgId)
          if (existing.waTs === msg.waTs && existing.text === msg.text && msg.text?.length > 5) {
            return true;
          }
          
          // Critério 3: timestamp muito próximo + mesmo tipo de mensagem
          if (existing.waTs && msg.waTs) {
            const timeDiff = Math.abs(new Date(existing.waTs).getTime() - new Date(msg.waTs).getTime());
            if (timeDiff < DUPLICATE_MESSAGE_THRESHOLD && existing.messageType === msg.messageType && existing.direction === msg.direction) {
              return true;
            }
          }
          
          return false;
        });
        
        if (exists) {
          debug.realtime('⚠️ Mensagem duplicada ignorada:', {
            msgId: msg.msgId?.slice(-6),
            text: msg.text?.substring(0, 30)
          });
          return prev;
        }

        debug.realtime('➕ ADICIONANDO nova mensagem ao estado:', {
          msgId: msg.msgId?.slice(-6),
          totalBefore: prev.messages.length,
          text: msg.text?.substring(0, 30)
        });

        const newMessages = [...prev.messages, msg].sort((a, b) => 
          new Date(a.waTs || a.timestamp || 0).getTime() - new Date(b.waTs || b.timestamp || 0).getTime()
        );

        // Persist to cache for future loads using idb putMany
        putMany([msg]).catch(console.warn);

        return {
          ...prev,
          messages: newMessages
        };
      });

      // Auto-scroll to show new message
      setTimeout(scrollToBottom, AUTO_SCROLL_DELAY);
    });

    unsubscribeRef.current = unsubscribe;

    // Cleanup on unmount or conversation change
    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [conversationState.selected, scrollToBottom]);

  /**
   * Carregar conversa específica
   */
  const loadConversation = useCallback(async (instance: string, identifier: string) => {
    if (!instance || !identifier) {
      console.warn('⚠️ Instância ou identificador inválido');
      return;
    }

    debug.liveConversation('Carregando conversa', { instance, identifier, type: identifier.includes('@') ? 'JID' : 'LID' });

    const loadKey = `${instance}:${identifier}`;
    currentLoadKeyRef.current = loadKey;
    metricsStartSelection(loadKey);

    // 0) Hidratar do cache primeiro (SWR)
    try {
      // Hidratar direto do IndexedDB; se houver mensagens, já renderizar sem loading
      // Para compatibilidade, tentar buscar por JID se identifier for LID
      const cacheKey = identifier.includes('@') ? identifier : identifier; // TODO: melhorar busca por LID
      const cached = await LiveConversationService.getCachedMessages(identifier, 200, instance);
      
      debug.cache('Verificando cache:', {
        cacheKey,
        cachedLength: cached?.length || 0,
        currentSelectionKey: currentSelectionKeyRef.current,
        currentLoadKey: currentLoadKeyRef.current,
        loadKey,
        keysMatch: currentSelectionKeyRef.current === loadKey && currentLoadKeyRef.current === loadKey
      });
      
      if (currentSelectionKeyRef.current === loadKey && currentLoadKeyRef.current === loadKey) {
        if (Array.isArray(cached) && cached.length > 0) {
          debug.cache('DEFININDO MENSAGENS DO CACHE NO ESTADO:', {
            cachedMessagesCount: cached.length,
            sampleCached: cached.slice(0, 3).map(m => ({
              id: m.msgId?.slice(-6),
              text: m.text?.substring(0, 30)
            }))
          });
          setConversationState(prev => ({ ...prev, messages: cached, loading: false }));
          metricsRecordCacheHit();
          metricsFirstPaint(loadKey, 'cache');
        } else {
          debug.cache('Cache vazio, ativando loading');
          setConversationState(prev => ({ ...prev, loading: true }));
        }
      } else {
        debug.cache('CHAVES NÃO COINCIDEM! Cache não será aplicado.');
      }
    } catch {
      if (currentSelectionKeyRef.current === loadKey && currentLoadKeyRef.current === loadKey) {
        setConversationState(prev => ({ ...prev, loading: true }));
      }
    }

    try {
      // 1. Carregar mensagens básicas
      // Para compatibilidade, usar JID para busca na API (serviço ainda espera JID)
      const apiKey = identifier.includes('@') ? identifier : identifier; // TODO: adaptar serviço para LID
      
      debug.liveConversation('🔍 Tentando carregar mensagens da API:', {
        instance,
        apiKey,
        identifier,
        identifierType: identifier.includes('@') ? 'JID' : 'LID'
      });
      
      const messages = await LiveConversationService.loadConversation(instance, apiKey, MESSAGES_PAGE_SIZE);
      metricsRecordNetworkFetch();
      
      console.log('🔍🎯 ==================== HOOK RECEBEU MENSAGENS ====================');
      console.log('🔍🎯 Total de mensagens recebidas:', messages.length);
      console.log('🔍🎯 Todas as mensagens:', messages.map((m, idx) => ({
        index: idx,
        msgId: m.msgId?.slice(-10),
        text: m.text?.substring(0, 40),
        type: m.messageType,
        timestamp: m.waTs,
        direction: (m as any).direction
      })));
      
      debug.liveConversation('📨 Mensagens retornadas da API:', {
        messageCount: messages.length,
        hasMessages: messages.length > 0,
        sampleMessages: messages.slice(0, 3).map(m => ({
          id: m.msgId?.slice(-6),
          text: m.text?.substring(0, 30),
          type: m.messageType,
          time: m.waTs
        }))
      });
      
      // Ordenar por timestamp (antigas -> novas) para consistência de scroll e cache
      messages.sort((a, b) => new Date(a.waTs || a.timestamp || 0).getTime() - new Date(b.waTs || b.timestamp || 0).getTime());
      
      debug.liveConversation('Mensagens carregadas', {
        count: messages.length,
        sample: messages.slice(0, 3).map(m => ({
          id: m.msgId?.slice(-6),
          text: m.text?.substring(0, 30),
          type: m.messageType,
          time: m.waTs
        }))
      });
      
      // 2. Atualizar estado com mensagens básicas (complemento); respeitar cache pré-renderizado
      debug.liveConversation('Verificando chaves:', {
        currentSelectionKey: currentSelectionKeyRef.current,
        currentLoadKey: currentLoadKeyRef.current,
        loadKey,
        keysMatch: currentSelectionKeyRef.current === loadKey && currentLoadKeyRef.current === loadKey,
        messagesLength: messages.length
      });
      
      if (currentSelectionKeyRef.current === loadKey && currentLoadKeyRef.current === loadKey) {
        debug.liveConversation('✅ DEFININDO MENSAGENS NO ESTADO:', {
          previousMessagesCount: conversationState.messages?.length || 0,
          newMessagesCount: messages.length,
          loadKey,
          currentSelectionKey: currentSelectionKeyRef.current,
          currentLoadKey: currentLoadKeyRef.current,
          sampleMessages: messages.slice(0, 3).map(m => ({
            id: m.msgId?.slice(-6),
            text: m.text?.substring(0, 30),
            type: m.messageType,
            direction: m.direction
          }))
        });
        
        setConversationState(prev => {
          debug.liveConversation('🔄 Estado anterior:', {
            prevMessagesCount: prev.messages?.length || 0,
            prevLoading: prev.loading,
            prevError: prev.error,
            prevHasMore: prev.hasMoreMessages
          });
          
          const newState = {
            ...prev,
            messages,
            loading: false,
            error: null,
            // ✅ CORREÇÃO: Sempre assumir true no carregamento inicial
            // Será atualizado quando tentar carregar mais antigas
            hasMoreMessages: messages.length > 0
          };
          
          debug.liveConversation('🔄 Novo estado:', {
            newMessagesCount: newState.messages?.length || 0,
            newLoading: newState.loading,
            newError: newState.error,
            newHasMore: newState.hasMoreMessages, // 🐛 DEBUG
            messagesLengthCheck: `${messages.length} >= 50 = ${messages.length >= 50}` // 🐛 DEBUG
          });
          
          return newState;
        });
        
        if (!(conversationState.messages && conversationState.messages.length > 0)) {
          metricsFirstPaint(loadKey, 'network');
        }
      } else {
        debug.liveConversation('❌ CHAVES NÃO COINCIDEM! Mensagens não serão definidas:', {
          currentSelectionKey: currentSelectionKeyRef.current,
          currentLoadKey: currentLoadKeyRef.current,
          expectedLoadKey: loadKey,
          selectionKeyMatch: currentSelectionKeyRef.current === loadKey,
          loadKeyMatch: currentLoadKeyRef.current === loadKey
        });
      }

      // 2.1 Persistência já acontece no serviço via IndexedDB

      // Descriptografia removida - agora é sob demanda no MediaRenderer

    } catch (error) {
      debug.liveConversation('❌ Erro ao carregar conversa:', {
        error: error.msg_content,
        stack: error.stack,
        instance,
        identifier,
        loadKey,
        currentSelectionKey: currentSelectionKeyRef.current,
        currentLoadKey: currentLoadKeyRef.current
      });
      
      if (currentSelectionKeyRef.current === loadKey && currentLoadKeyRef.current === loadKey) {
        setConversationState(prev => ({
          ...prev,
          loading: false,
          error: error.msg_content || 'Erro ao carregar mensagens',
          messages: [] // Garantir que o array está vazio em caso de erro
        }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Selecionar conversa (com limpeza de estado)
   */
  const selectConversation = useCallback((selection: ConversationSelection) => {
    debug.selection('Selecionando conversa', selection);
    debug.selection('Debug seleção', {
      hasJid: !!selection.jid,
      hasLid: !!selection.lid,
      hasInstance: !!selection.instance,
      jidValue: selection.jid,
      lidValue: selection.lid,
      instanceValue: selection.instance
    });
    
    // ✅ NOVA LÓGICA: usar LID como principal, gerar se necessário
    let primaryId = selection.lid;
    let jid = selection.jid;
    
    // Se não tem LID mas tem JID, gerar LID
    if (!primaryId && jid) {
      primaryId = generateLID(jid, selection.instance);
      debug.liveConversation('LID gerado a partir de JID', { jid, generatedLid: primaryId });
    }
    
    // Se não tem JID mas tem LID, tentar resolver do cache (compatibilidade)
    if (!jid && primaryId) {
      const mapKey = `wa:jid-map:${selection.instance}`;
      try {
        const raw = localStorage.getItem(mapKey);
        const parsed = raw ? JSON.parse(raw) : {};
        jid = parsed[primaryId]; // buscar JID por LID
      } catch (error) {
        debug.warn('Falha ao buscar JID do cache', { primaryId, error });
      }
    }

    // Validação: precisamos de pelo menos um identificador
    if (!primaryId && !jid) {
      debug.warn('Nenhum identificador válido para seleção, abortando carregamento', {
        selection,
        primaryId,
        jid,
        hasLid: !!selection.lid,
        hasJid: !!selection.jid,
        hasInstance: !!selection.instance
      });
      setConversationState(prev => ({ ...prev, messages: [], selected: selection, loading: false, error: null }));
      return;
    }

    // ✅ CORREÇÃO: Log detalhado dos identificadores que serão usados
    debug.liveConversation('🔑 Identificadores para carregamento:', {
      primaryId,
      jid,
      willUsePrimaryId: !!primaryId,
      willUseJid: !!jid,
      instance: selection.instance
    });

    // Usar JID como chave principal se disponível, LID como fallback
    const keyForSelection = jid || primaryId || '';
    const normalizedSelection = { 
      ...selection, 
      lid: primaryId,
      jid: jid
    } as ConversationSelection;
    
    const selectionKey = `${normalizedSelection.instance}:${keyForSelection}`;
    currentSelectionKeyRef.current = selectionKey;
    currentLoadKeyRef.current = selectionKey;

    // Hidratar do cache sem limpar lista; ativar loading só se não houver cache
    setConversationState(prev => ({
      ...prev,
      selected: normalizedSelection,
    }));

    // Carregar nova conversa usando a mesma chave para consistência
    const identifierForAPI = keyForSelection; // Usar mesma chave que selectionKey
    debug.api('Carregando com API', {
      keyForSelection,
      jid_available: jid,
      primaryId_available: primaryId,
      identifierForAPI,
      willUseJID: !!jid
    });
    loadConversation(normalizedSelection.instance, identifierForAPI);
  }, [loadConversation]);

  /**
   * Limpar conversa atual
   */
  const clearConversation = useCallback(() => {
    debug.liveConversation('Limpando conversa');
    setConversationState(LiveConversationService.clearConversationState());
  }, []);

  /**
   * 🚀 Adicionar mensagem otimista (enviada pelo sistema)
   */
  const addOptimisticMessage = useCallback((message: LiveMsg) => {
    debug.liveConversation('📤 Adicionando mensagem otimista:', {
      msgId: message.msgId?.slice(-6),
      text: message.text?.substring(0, 30),
      messageType: message.messageType
    });

    setConversationState(prev => {
      // Verificar se a mensagem já existe (evitar duplicatas)
      const exists = prev.messages.some(existing => 
        existing.msgId === message.msgId ||
        (existing.text === message.text && existing.waTs === message.waTs)
      );

      if (exists) {
        debug.liveConversation('⚠️ Mensagem otimista já existe, ignorando');
        return prev;
      }

      const newMessages = [...prev.messages, message].sort((a, b) => 
        new Date(a.waTs || a.timestamp || 0).getTime() - new Date(b.waTs || b.timestamp || 0).getTime()
      );

      // Persistir no cache
      putMany([message]).catch(console.warn);

      return {
        ...prev,
        messages: newMessages
      };
    });

    // Auto-scroll para mostrar a nova mensagem
    setTimeout(scrollToBottom, AUTO_SCROLL_DELAY);
  }, [scrollToBottom]);

  /**
   * Limpar cache e recarregar conversa
   */
  const clearCacheAndReload = useCallback(async () => {
    if (!conversationState.selected) return;

    const { instance, jid } = conversationState.selected;
    if (!instance || !jid) return;

    try {
      // Limpar cache
      await LiveConversationService.clearCache(instance, jid);
      
      // Recarregar conversa forçando busca da API
      setConversationState(prev => ({ ...prev, messages: [], loading: true }));
      await loadConversation(instance, jid);
      
      debug.liveConversation('Cache limpo e conversa recarregada', { instance, jid });
    } catch (error) {
      console.error('❌ Erro ao limpar cache e recarregar:', error);
    }
  }, [conversationState.selected, loadConversation]);

  // Valores derivados
  const isLoading = conversationState.loading;
  const hasMessages = conversationState.messages.length > 0;
  const selectedConversation = conversationState.selected;
  const hasMoreMessages = conversationState.hasMoreMessages || false;
  const loadingMore = conversationState.loadingOlder || false;

  // Debug: Log estado do botão (apenas em development)
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      debug.liveConversation('📊 Estado do botão "Carregar mais":', {
        hasMoreMessages,
        loadingMore,
        messagesCount: conversationState.messages.length
      });
    }
  }, [hasMoreMessages, loadingMore, conversationState.messages.length]);

  // Função compartilhada para carregar mensagens antigas
  // 🔧 FIX: Remover dependências desnecessárias para evitar loop
  const loadOlderMessages = useCallback(async () => {
    // Capturar valores atuais do estado usando state updater
    let shouldProceed = true;
    let sel: ConversationSelection | null = null;
    let msgs: LiveMsg[] = [];
    
    setConversationState(prev => {
      sel = prev.selected;
      msgs = prev.messages;
      
      if (!sel || msgs.length === 0 || prev.loading) {
        shouldProceed = false;
        return prev;
      }
      
      // ⚠️ PROTEÇÃO: evitar carregamentos desnecessários
      if (prev.loadingOlder) {
        debug.liveConversation('🛑 Carregamento já em andamento - pulando', { jid: sel.jid });
        shouldProceed = false;
        return prev;
      }
      
      return { ...prev, loadingOlder: true };
    });
    
    if (!shouldProceed || !sel || msgs.length === 0) return;
    
    const oldest = msgs[0] as MessageTimestamp;
    const ms = getMessageTimestampMs(oldest);
    if (ms === 0) {
      setConversationState(prev => ({ ...prev, loadingOlder: false }));
      return;
    }

    try {
      const older = await LiveConversationService.loadOlderMessages(sel.jid, ms, MESSAGES_PAGE_SIZE, sel.instance);
      
      if (older.length > 0 && currentSelectionKeyRef.current === `${sel.instance}:${sel.jid}`) {
        debug.liveConversation('✅ Mensagens antigas carregadas', { count: older.length, jid: sel.jid });
        setConversationState(prev => ({
          ...prev,
          messages: [...older, ...prev.messages],
          loadingOlder: false,
          hasMoreMessages: older.length >= MESSAGES_PAGE_SIZE // Se retornou página completa, pode haver mais
        }));
      } else {
        debug.liveConversation('🛑 Sem mensagens antigas ou conversa mudou', { olderCount: older.length, jid: sel.jid });
        setConversationState(prev => ({ 
          ...prev, 
          loadingOlder: false,
          hasMoreMessages: false // Não há mais mensagens
        }));
      }
    } catch (error) {
      debug.liveConversation('❌ Erro ao carregar mensagens antigas', { error, jid: sel.jid });
      setConversationState(prev => ({ ...prev, loadingOlder: false }));
    }
  }, []); // 🔧 FIX: Array vazio - usar state updater function

  return {
    // Estado
    conversationState,
    
    // Ações
    loadConversation,
    clearConversation,
    selectConversation,
    addOptimisticMessage,
    // Carregar mais antigas (scroll infinito - compatibilidade)
    async loadOlder() {
      await loadOlderMessages();
    },
    
    // 🆕 Carregar mais (botão "Carregar mais")
    loadMore: loadOlderMessages,
    
    // Utils
    scrollToBottom,
    clearCacheAndReload,
    
    // Status
    isLoading,
    hasMessages,
    selectedConversation,
    hasMoreMessages, // 🆕 NOVO
    loadingMore // 🆕 NOVO
  };
}

