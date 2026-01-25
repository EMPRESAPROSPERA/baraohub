import React, { useCallback, useEffect, useRef, useState } from "react";
import { LiveMsg } from "@/modules/plataforma/atendimento/_base/whatsapp-live/types/LiveMsg";
import { ConversationSelection, LiveConversationState } from "../types/index";
import { LiveConversationService, MediaDecryptionService } from "../services/index";
import { scheduleIdle } from "../utils/idle";
import { metricsFirstPaint, metricsRecordCacheHit, metricsRecordNetworkFetch, metricsStartSelection } from "../utils/metrics";
import { subscribeLive } from "../services/liveClient";
import { putMany } from "../services/idb";
import { compareIdentifiers, debugIdentifiers, generateLID, getBestIdentifier } from "../utils/identifierUtils";
import { debug } from '@/core/modules/debug-control';
import { staticClient as supabase } from '@/integrations/supabase/staticClient';
import { TABLES } from "@/core/utils/supabase-tables";
import { 
  AUTO_SCROLL_DELAY, 
  AUTO_SYNC_INTERVAL, 
  DUPLICATE_MESSAGE_THRESHOLD,
  MESSAGES_PAGE_SIZE,
  POLLING_INTERVAL,
  POLLING_THRESHOLD
} from "../constants/pagination";
import { MessageTimestamp, getMessageTimestampMs } from "../types/message";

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
  selectConversation: (selection: ConversationSelection) => Promise<void>;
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
   */
  useEffect(() => {
    if (conversationState.messages.length > 0) {
      // Delay pequeno para garantir que o DOM foi atualizado
      setTimeout(scrollToBottom, 100);
    }
  }, [conversationState.messages, scrollToBottom]);

  /**
   * ⚡ POLLING INTELIGENTE: Verifica por novas mensagens periodicamente
   * como fallback caso o realtime falhe
   */
  useEffect(() => {
    if (!conversationState.selected?.jid) return;
    
    const pollInterval = POLLING_INTERVAL;
    const intervalId = setInterval(async () => {
      // Só faz polling se não teve atividade realtime recente
      const now = Date.now();
      const lastMessage = conversationState.messages[conversationState.messages.length - 1];
      const lastMessageTime = lastMessage ? new Date(lastMessage.waTs || lastMessage.timestamp || 0).getTime() : 0;
      
      // Se a última mensagem foi há mais do que o threshold, verificar por novas
      if (now - lastMessageTime > POLLING_THRESHOLD) {
        try {
          const newer = await LiveConversationService.loadNewerMessages(
            conversationState.selected.jid, 
            lastMessageTime,
            10, // máximo 10 mensagens
            conversationState.selected.instance
          );
          
          if (newer.length > 0) {
            debug.liveConversation('🔄 Polling encontrou novas mensagens:', {
              count: newer.length,
              jid: conversationState.selected.jid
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      
      // ✅ NOVO FILTRO: Priorizar matching por conversationID (UUID do banco)
      const msgConversationId = msg.conversationId;
      const selectedConversationId = selected.conversationId;
      
      const isMatchById = msgConversationId && selectedConversationId && msgConversationId === selectedConversationId;
      
      // Se não deu match por ID, tentar por LID/JID (fallback)
      const msgIdentifier = getBestIdentifier(msg.remoteLid, msg.remoteJid);
      const selectedIdentifier = getBestIdentifier(selected.lid, selected.jid);
      const isMatchByIdentifier = compareIdentifiers(msgIdentifier, selectedIdentifier);
      
      if (!isMatchById && !isMatchByIdentifier) {
        // Debug SEMPRE para troubleshooting de filtros
        const debugInfo = debugIdentifiers(msgIdentifier, selectedIdentifier);
        debug.realtime('🚫 MENSAGEM FILTRADA (não é da conversa atual):', {
          msgId: msg.msgId?.slice(-6),
          reason: 'Nenhum identificador confere',
          msgConvId: msgConversationId,
          selectedConvId: selectedConversationId,
          debugInfo,
          msgFrom: msgIdentifier?.substring(0, 20),
          expectedFor: selectedIdentifier?.substring(0, 20)
        });
        return;
      }

      debug.realtime('✅ MENSAGEM ACEITA por ' + (isMatchById ? 'ID de conversa' : 'Identificador') + ':', {
        msgId: msg.msgId?.slice(-6),
        conversationId: msg.conversationId,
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
   * ✅ MELHORIA: Agora aceita conversationId opcional para busca mais eficiente
   */
  const loadConversation = useCallback(async (instance: string, identifier: string, conversationId?: string) => {
    if (!instance || !identifier) {
      console.warn('⚠️ Instância ou identificador inválido');
      return;
    }

    debug.liveConversation('Carregando conversa', { 
      instance, 
      identifier, 
      type: identifier.includes('@') ? 'JID' : 'LID',
      hasConversationId: !!conversationId,
      conversationId
    });

    const loadKey = `${instance}:${identifier}`;
    // 🔧 CORREÇÃO: Atualizar ambas as chaves para garantir consistência
    // Se já existe uma selectionKey, manter consistência; caso contrário, criar nova
    if (currentSelectionKeyRef.current && currentSelectionKeyRef.current !== loadKey) {
      // Se a chave de seleção existe mas é diferente, pode ser uma mudança de conversa
      // Atualizar ambas para a nova chave
      debug.liveConversation('🔄 Atualizando chaves para nova conversa:', {
        oldSelectionKey: currentSelectionKeyRef.current,
        newLoadKey: loadKey
      });
      currentSelectionKeyRef.current = loadKey;
    } else if (!currentSelectionKeyRef.current) {
      // Se não há selectionKey, criar uma nova
      currentSelectionKeyRef.current = loadKey;
    }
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
      
      // ✅ FORMA CORRETA: Priorizar conversationId (ID da tabela) quando disponível
      // conversationId é o ID da tabela mod_comercial_atendimento_chat_conversations.id (PK)
      // Será usado para buscar mensagens via FK conversation_id na tabela de mensagens
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);
      // ✅ Priorizar conversationId passado como parâmetro (ID da tabela)
      const detectedConversationId = conversationId || (isUuid ? identifier : null);
      
      debug.liveConversation('🔍 Carregando mensagens usando ID da tabela e FK:', {
        instance,
        apiKey,
        identifier,
        identifierType: identifier.includes('@') ? 'JID' : (isUuid ? 'UUID (ID da tabela)' : 'LID'),
        isUuid,
        hasConversationId: !!detectedConversationId,
        conversationId: detectedConversationId, // ✅ ID da tabela mod_comercial_atendimento_chat_conversations.id
        passedConversationId: conversationId,
        metodo: detectedConversationId ? 'findMessagesByConversationId usando FK conversation_id' : 'busca por JID/LID',
        relacionamento: detectedConversationId ? 'PK id -> FK conversation_id' : 'N/A'
      });
      
      // ✅ FORMA CORRETA: Usar ID da tabela para buscar mensagens via FK
      // Se temos conversationId (ID da tabela), o serviço usará findMessagesByConversationId
      // que busca mensagens usando conversation_id (FK) que referencia mod_comercial_atendimento_chat_conversations.id
      const messages = await LiveConversationService.loadConversation(
        instance, 
        apiKey, 
        MESSAGES_PAGE_SIZE,
        detectedConversationId ? { conversationId: detectedConversationId } : undefined // ✅ ID da tabela (PK)
      );
      metricsRecordNetworkFetch();
      
      debug.liveConversation('📨 Mensagens retornadas da API:', {
        messageCount: messages.length,
        hasMessages: messages.length > 0,
        instance,
        apiKey,
        identifier,
        conversationId,
        sampleMessages: messages.slice(0, 3).map(m => ({
          id: m.msgId?.slice(-6),
          hasText: !!m.text,
          textPreview: m.text?.substring(0, 30),
          type: m.messageType,
          direction: m.direction,
          time: m.waTs
        })),
        allMessagesHaveText: messages.every(m => !!m.text),
        messagesWithText: messages.filter(m => !!m.text).length
      });
      
      // 🔍 DEBUG: Se não há mensagens, logar detalhes
      if (messages.length === 0) {
        console.warn('⚠️ [loadConversation] NENHUMA MENSAGEM RETORNADA DA API!', {
          instance,
          apiKey,
          identifier,
          identifierType: identifier.includes('@') ? 'JID' : (isUuid ? 'UUID (ID da tabela)' : 'LID'),
          hasConversationId: !!detectedConversationId,
          conversationId: detectedConversationId,
          loadKey,
          currentSelectionKey: currentSelectionKeyRef.current,
          currentLoadKey: currentLoadKeyRef.current,
          metodoUsado: detectedConversationId ? 'findMessagesByConversationId (FK)' : 'busca por JID/LID',
          acaoRecomendada: detectedConversationId 
            ? 'Verificar se há mensagens com conversation_id correspondente no banco'
            : 'Verificar se há mensagens para este JID/LID no banco'
        });
        debug.liveConversation('⚠️ NENHUMA MENSAGEM RETORNADA:', {
          instance,
          apiKey,
          identifier,
          identifierType: identifier.includes('@') ? 'JID' : 'LID',
          loadKey,
          currentSelectionKey: currentSelectionKeyRef.current,
          currentLoadKey: currentLoadKeyRef.current
        });
      }
      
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
      
      // 🔧 CORREÇÃO: Verificação mais flexível - se pelo menos uma chave coincide, definir mensagens
      // Isso evita problemas de sincronização entre JID e LID para a mesma conversa
      const keysMatch = currentSelectionKeyRef.current === loadKey && currentLoadKeyRef.current === loadKey;
      const hasActiveSelection = currentSelectionKeyRef.current && currentLoadKeyRef.current;
      const shouldSetMessages = keysMatch || (hasActiveSelection && currentLoadKeyRef.current === loadKey);
      
      if (shouldSetMessages) {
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
        // 🔧 CORREÇÃO: Se as chaves não coincidem exatamente, mas há uma seleção ativa,
        // ainda assim definir as mensagens se a instância e identificador base coincidirem
        const currentInstance = currentSelectionKeyRef.current?.split(':')[0];
        const loadInstance = loadKey.split(':')[0];
        const canFallback = currentInstance === loadInstance && currentInstance === instance;
        
        if (canFallback && conversationState.selected) {
          debug.liveConversation('⚠️ Chaves não coincidem exatamente, mas usando fallback:', {
            currentSelectionKey: currentSelectionKeyRef.current,
            currentLoadKey: currentLoadKeyRef.current,
            expectedLoadKey: loadKey,
            instanceMatch: currentInstance === loadInstance
          });
          
          // Definir mensagens mesmo com chaves diferentes se a instância coincidir
          setConversationState(prev => ({
            ...prev,
            messages,
            loading: false,
            error: null,
            hasMoreMessages: messages.length > 0
          }));
        } else {
          debug.liveConversation('❌ CHAVES NÃO COINCIDEM! Mensagens não serão definidas:', {
            currentSelectionKey: currentSelectionKeyRef.current,
            currentLoadKey: currentLoadKeyRef.current,
            expectedLoadKey: loadKey,
            selectionKeyMatch: currentSelectionKeyRef.current === loadKey,
            loadKeyMatch: currentLoadKeyRef.current === loadKey,
            canFallback
          });
          
          // 🔧 CORREÇÃO CRÍTICA: Mesmo quando chaves não coincidem, definir loading como false
          // para evitar loading infinito. O problema pode ser que a conversa mudou antes
          // das mensagens serem carregadas.
          setConversationState(prev => {
            // Só atualizar loading se ainda estiver na mesma seleção
            if (prev.selected?.lid === conversationState.selected?.lid || 
                prev.selected?.jid === conversationState.selected?.jid) {
              return {
                ...prev,
                loading: false,
                error: 'Conversa mudou durante o carregamento'
              };
            }
            return prev;
          });
        }
      }

      // 2.1 Persistência já acontece no serviço via IndexedDB

      // Descriptografia removida - agora é sob demanda no MediaRenderer
      
      // 🔧 CORREÇÃO CRÍTICA: Garantir que loading seja false mesmo quando não há mensagens
      // ou quando as chaves não coincidem. Isso evita loading infinito.
      if (currentSelectionKeyRef.current === loadKey && currentLoadKeyRef.current === loadKey) {
        // Verificar se o loading ainda está true (pode ter sido definido como false acima)
        setConversationState(prev => {
          if (prev.loading === true && prev.selected?.lid === conversationState.selected?.lid) {
            debug.liveConversation('🔧 Forçando loading=false (garantia final)', {
              loadKey,
              messagesCount: messages.length,
              hasMessages: messages.length > 0
            });
            return {
              ...prev,
              loading: false,
              // Se não há mensagens e não há erro, manter mensagens vazias
              messages: prev.messages.length === 0 && messages.length === 0 ? [] : prev.messages
            };
          }
          return prev;
        });
      }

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
  const selectConversation = useCallback(async (selection: ConversationSelection) => {
    console.log('🚀 [selectConversation] ===== INICIANDO SELEÇÃO DE CONVERSA =====', {
      conversationId: selection.conversationId,
      jid: selection.jid,
      lid: selection.lid,
      instance: selection.instance,
      name: selection.name,
      fullSelection: selection
    });
    
    debug.selection('Selecionando conversa', selection);
    debug.selection('Debug seleção', {
      hasJid: !!selection.jid,
      hasLid: !!selection.lid,
      hasInstance: !!selection.instance,
      hasConversationId: !!selection.conversationId,
      jidValue: selection.jid,
      lidValue: selection.lid,
      instanceValue: selection.instance,
      conversationIdValue: selection.conversationId
    });
    
    // ✅ NOVA LÓGICA: usar LID como principal, gerar se necessário
    let primaryId = selection.lid;
    let jid = selection.jid;
    
    // Se não tem LID mas tem JID, gerar LID
    if (!primaryId && jid) {
      primaryId = generateLID(jid, selection.instance);
      debug.liveConversation('LID gerado a partir de JID', { jid, generatedLid: primaryId });
    }
    
    // Se não tem JID mas tem LID, tentar resolver do cache e depois do banco
    if (!jid && primaryId) {
      // 1. Tentar buscar do localStorage primeiro (mais rápido)
      const mapKey = `wa:jid-map:${selection.instance}`;
      try {
        const raw = localStorage.getItem(mapKey);
        const parsed = raw ? JSON.parse(raw) : {};
        jid = parsed[primaryId]; // buscar JID por LID
        if (jid) {
          debug.liveConversation('✅ JID encontrado no localStorage', { primaryId, jid });
        }
      } catch (error) {
        debug.warn('Falha ao buscar JID do cache', { primaryId, error });
      }
      
      // 2. Se não encontrou no cache, buscar no banco
      if (!jid && primaryId) {
        try {
          // 🔧 CORREÇÃO: Buscar JID do banco quando só temos LID
          const { data: conversation } = await supabase
            .from(TABLES.CHAT_CONVERSATIONS)
            .select('whatsapp_id')
            .eq('id', primaryId)
            .maybeSingle();
          
          if (conversation?.whatsapp_id) {
            jid = conversation.whatsapp_id;
            debug.liveConversation('✅ JID encontrado no banco', { primaryId, jid });
            
            // Salvar no cache para próximas vezes
            try {
              const mapKey = `wa:jid-map:${selection.instance}`;
              const raw = localStorage.getItem(mapKey);
              const parsed = raw ? JSON.parse(raw) : {};
              parsed[primaryId] = jid;
              localStorage.setItem(mapKey, JSON.stringify(parsed));
            } catch (cacheError) {
              debug.warn('Falha ao salvar JID no cache', { cacheError });
            }
          } else {
            debug.warn('⚠️ Conversa não encontrada no banco para buscar JID', { primaryId });
          }
        } catch (dbError) {
          debug.warn('Falha ao buscar JID do banco', { primaryId, dbError });
        }
      }
    }

    // ✅ CORREÇÃO: Se temos conversationId (ID da tabela), podemos buscar mensagens diretamente por ele
    // Não precisamos de JID ou LID quando temos conversationId, pois usaremos FK conversation_id
    const conversationId = selection.conversationId;
    
    // Validação: precisamos de pelo menos um identificador (conversationId, JID ou LID)
    if (!conversationId && !primaryId && !jid) {
      console.error('❌ [selectConversation] Nenhum identificador válido para seleção, abortando carregamento', {
        selection,
        conversationId,
        primaryId,
        jid,
        hasConversationId: !!selection.conversationId,
        hasLid: !!selection.lid,
        hasJid: !!selection.jid,
        hasInstance: !!selection.instance,
        problema: 'Sem conversationId, JID ou LID - impossível buscar mensagens'
      });
      setConversationState(prev => ({ ...prev, messages: [], selected: selection, loading: false, error: null }));
      return;
    }
    
    // ✅ Se temos conversationId mas não temos JID/LID, ainda podemos buscar mensagens usando conversationId diretamente
    if (conversationId && !jid && !primaryId) {
      console.log('✅ [selectConversation] Temos conversationId mas não JID/LID - usaremos conversationId para buscar mensagens diretamente via FK', {
        conversationId,
        metodo: 'findMessagesByConversationId usando conversation_id (FK)'
      });
    }

    // ✅ CORREÇÃO: Log detalhado dos identificadores que serão usados
    debug.liveConversation('🔑 Identificadores para carregamento:', {
      primaryId,
      jid,
      conversationId: selection.conversationId,
      willUsePrimaryId: !!primaryId,
      willUseJid: !!jid,
      willUseConversationId: !!selection.conversationId,
      instance: selection.instance
    });

    // ✅ CORREÇÃO CRÍTICA: Priorizar conversationId se disponível
    // Usar conversationId como identificador principal se disponível, senão usar JID ou LID
    // conversationId já foi extraído acima, então apenas usar ele
    const keyForSelection = conversationId || jid || primaryId || '';
    const normalizedSelection = { 
      ...selection, 
      lid: primaryId,
      jid: jid,
      conversationId: conversationId // ✅ Garantir que conversationId seja preservado
    } as ConversationSelection;
    
    const selectionKey = `${normalizedSelection.instance}:${keyForSelection}`;
    currentSelectionKeyRef.current = selectionKey;
    currentLoadKeyRef.current = selectionKey;

    // 🔧 CORREÇÃO: Definir loading explicitamente ao selecionar nova conversa
    // Isso garante que o loading seja resetado corretamente
    setConversationState(prev => ({
      ...prev,
      selected: normalizedSelection,
      loading: true, // Definir loading explicitamente ao iniciar nova seleção
      error: null, // Limpar erros anteriores
    }));

    // Carregar nova conversa usando a mesma chave para consistência
    // ✅ FORMA CORRETA: Priorizar conversationId (ID da tabela mod_comercial_atendimento_chat_conversations.id)
    // Quando temos conversationId, usar findMessagesByConversationId que busca por conversation_id (FK)
    // Esta é a forma correta de trabalhar com relacionamentos: usar ID da tabela (PK) e FK da tabela relacionada
    const identifierForAPI = jid || primaryId || conversationId || keyForSelection; // Usar JID/LID se disponível, fallback para conversationId
    const conversationIdForLoad = conversationId || undefined; // ✅ ID da tabela mod_comercial_atendimento_chat_conversations.id (PK)
    
    debug.api('🚀 [selectConversation] Iniciando carregamento usando ID da tabela e FK:', {
      keyForSelection,
      jid_available: jid,
      primaryId_available: primaryId,
      conversationId_available: conversationId, // ✅ ID da tabela (PK)
      conversationIdType: conversationId ? 'ID da tabela (UUID)' : 'não disponível',
      identifierForAPI,
      conversationIdForLoad,
      metodo: conversationIdForLoad ? 'Usará findMessagesByConversationId com FK conversation_id' : 'Buscará por JID/LID',
      relacionamento: conversationIdForLoad ? 'mod_comercial_atendimento_chat_conversations.id -> mod_comercial_atendimento_chat_conversations_messages.conversation_id' : 'N/A',
      willUseJID: !!jid && !conversationIdForLoad,
      willUseLID: !!primaryId && !jid && !conversationIdForLoad,
      willUseConversationId: !!conversationIdForLoad, // ✅ Priorizar ID da tabela
      selectionKey,
      normalizedSelection: {
        instance: normalizedSelection.instance,
        jid: normalizedSelection.jid,
        lid: normalizedSelection.lid,
        conversationId: normalizedSelection.conversationId // ✅ ID da tabela (PK)
      }
    });
    
    // ✅ FORMA CORRETA: Passar conversationId (ID da tabela) para busca usando FK
    // O serviço usará findMessagesByConversationId que busca por conversation_id (FK)
    try {
      // Passar conversationId (ID da tabela) como parâmetro para busca eficiente usando FK
      await loadConversation(normalizedSelection.instance, identifierForAPI, conversationIdForLoad);
      
      // 🔍 DEBUG: Verificar estado após carregamento
      debug.liveConversation('✅ [selectConversation] Carregamento concluído', {
        instance: normalizedSelection.instance,
        identifier: identifierForAPI,
        currentSelectionKey: currentSelectionKeyRef.current,
        currentLoadKey: currentLoadKeyRef.current
      });
    } catch (error) {
      debug.liveConversation('❌ Erro ao carregar conversa em selectConversation:', {
        error: error.message,
        errorStack: error.stack,
        instance: normalizedSelection.instance,
        identifier: identifierForAPI
      });
      setConversationState(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Erro ao carregar conversa'
      }));
    }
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
  const loadOlderMessages = useCallback(async () => {
    const sel = conversationState.selected;
    if (!sel || conversationState.messages.length === 0 || conversationState.loading) return;
    
    // ⚠️ PROTEÇÃO: evitar carregamentos desnecessários
    if (conversationState.loadingOlder) {
      debug.liveConversation('🛑 Carregamento já em andamento - pulando', { jid: sel.jid });
      return;
    }
    
    if (conversationState.messages.length === 0) return;
    
    const oldest = conversationState.messages[0] as MessageTimestamp;
    const ms = getMessageTimestampMs(oldest);
    if (ms === 0) return;

    setConversationState(prev => ({ ...prev, loadingOlder: true }));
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
  }, [conversationState.selected, conversationState.messages, conversationState.loading, conversationState.loadingOlder]);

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

