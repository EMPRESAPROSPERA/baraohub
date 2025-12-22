import { LiveMsg } from "@/modules/plataforma/atendimento/_base/whatsapp-live/types/LiveMsg";
import { getByJidDesc, putMany } from "../services/idb";
import { findMessages, findMessagesByConversationId, mapToLiveMsgs } from "../services/bootstrap";
import { ConversationSelection, LiveConversationState } from "../types/index";
import { filterMessagesByJid, sortMessagesChronologically } from "../utils/index";
import { debug } from '@/core/modules/debug-control';
import { mediaCache } from "../utils/mediaCache";

export class LiveConversationService {
  private static lastFetchMsByKey: Map<string, number> = new Map();
  private static cleanupInterval: NodeJS.Timeout | null = null;
  /**
   * Carregar mensagens de uma conversa específica
   * ✅ MELHORIA: Agora aceita conversationId diretamente para busca mais eficiente
   */
  static async loadConversation(
    instance: string, 
    jidOrConversationId: string,
    limit: number = 50,
    options?: { conversationId?: string }
  ): Promise<LiveMsg[]> {
    const conversationId = options?.conversationId;
    const isConversationId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(jidOrConversationId);
    const actualConversationId = conversationId || (isConversationId ? jidOrConversationId : null);
    
    debug.liveConversationService('Carregando conversa específica', { 
      instance, 
      jidOrConversationId, 
      limit,
      hasConversationId: !!actualConversationId,
      isDirectConversationId: isConversationId
    });
    
    try {
      // ✅ FORMA CORRETA: Se temos conversationId (ID da tabela mod_comercial_atendimento_chat_conversations.id),
      // usar findMessagesByConversationId que busca por conversation_id (FK) na tabela de mensagens
      if (actualConversationId) {
        debug.liveConversationService('✅ Usando ID da tabela (conversation.id) para buscar mensagens via FK (conversation_id)', {
          conversationId: actualConversationId,
          note: 'Usando relacionamento correto: mod_comercial_atendimento_chat_conversations.id -> mod_comercial_atendimento_chat_conversations_messages.conversation_id'
        });
        
        // Buscar mensagens diretamente por conversation_id (FK que referencia mod_comercial_atendimento_chat_conversations.id)
        const dbMessages = await findMessagesByConversationId(actualConversationId, { limit });
        
        // Mapear para LiveMsg
        const apiMessages = mapToLiveMsgs(instance, '', dbMessages);
        
        debug.liveConversationService('✅ Mensagens carregadas usando ID da tabela e FK correta', { 
          messageCount: apiMessages.length, 
          conversationId: actualConversationId,
          method: 'findMessagesByConversationId usando conversation_id (FK)',
          sampleMessages: apiMessages.slice(0, 3).map(m => ({
            msgId: m.msgId?.slice(-6),
            hasText: !!m.text,
            textPreview: m.text?.substring(0, 50),
            messageType: m.messageType,
            direction: m.direction
          }))
        });
        
        // 🔍 DEBUG CRÍTICO: Se não há mensagens retornadas, logar detalhes
        if (apiMessages.length === 0) {
          console.warn('⚠️ [LiveConversationService] findMessagesByConversationId retornou array vazio!', {
            conversationId: actualConversationId,
            instance,
            dbMessagesWereFound: 'verificar logs de findMessagesByConversationId'
          });
        }
        
        return apiMessages;
      }
      
      // 1. Tentar carregar do cache local primeiro (separado por instância)
      const cacheKey = `${instance}:${jidOrConversationId}`;
      const cachedMessages = await this.loadFromCache(cacheKey, limit);
      const cachedLatestTs = this.getLatestTimestampMs(cachedMessages);
      const chatsLastTs = await this.getChatsListLastMessageTimeMs(instance, jidOrConversationId);
      const isUpToDate = cachedMessages.length > 0 && (chatsLastTs ? cachedLatestTs >= chatsLastTs : false);
      
      const key = this.getConversationId(instance, jidOrConversationId);
      const lastFetch = this.lastFetchMsByKey.get(key) || 0;
      const withinCooldown = Date.now() - lastFetch < 60_000; // 60s

      // 2. ✅ CORREÇÃO: Lógica de cache mais inteligente
      if (cachedMessages.length > 0 && isUpToDate && withinCooldown) {
        debug.cache('Cache está atualizado com a lista de chats. Pulando chamada à API para', cacheKey);
        return cachedMessages;
      }
      
      // ✅ NOVO: Se cache está vazio ou muito antigo, sempre buscar da API
      if (cachedMessages.length === 0 || !withinCooldown) {
        debug.cache('Cache vazio ou muito antigo, buscando da API', { cacheKey, cachedLength: cachedMessages.length, withinCooldown });
      }

      // 2b. Buscar da Evolution API (fallback para quando não temos conversationId)
      const apiMessages = await this.loadFromAPI(instance, jidOrConversationId, limit);
      
      // 2c. Atualizar metadados de instância para rastreamento de mensagens
      this.updateInstanceMetadata(instance, apiMessages);
      this.lastFetchMsByKey.set(key, Date.now());
      
      // 3. Combinar e organizar mensagens
      const allMessages = this.combineMessages(cachedMessages, apiMessages);
      
      // 4. Salvar no cache (apenas as novas)
      if (apiMessages.length > 0) {
        await this.saveToCache(apiMessages);
      }
      
      debug.liveConversationService('✅ Conversa carregada', { 
        messageCount: allMessages.length, 
        jidOrConversationId,
        usedConversationId: !!actualConversationId
      });
      return allMessages;
      
    } catch (error) {
      debug.liveConversationService('❌ Erro ao carregar conversa:', {
        error: error.message,
        stack: error.stack,
        instance,
        jidOrConversationId,
        conversationId: actualConversationId,
        limit
      });
      throw error;
    }
  }

  /**
   * Carregar mensagens do cache local (agora com suporte a instância)
   */
   private static async loadFromCache(cacheKey: string, limit: number): Promise<LiveMsg[]> {
    try {
      // Se a chave contém instância (formato: instance:jid), extrair o JID puro e instância
      const [instance, ...jidParts] = cacheKey.includes(':') ? cacheKey.split(':') : [null, cacheKey];
      const jid = jidParts.join(':') || cacheKey;
      
      const cached = await getByJidDesc(jid, limit);
      if (cached.length > 0) {
        // Validar e filtrar mensagens
        let validMessages = filterMessagesByJid(cached as LiveMsg[], jid);
        
        // Se temos instância específica, filtrar apenas mensagens dessa instância
        if (instance) {
          validMessages = this.filterMessagesByInstance(validMessages, instance);
        }
        
        // Converter para ordem cronológica (cache vem em desc)
        const sorted = sortMessagesChronologically(validMessages);
        
        debug.cache(`Cache carregado: ${sorted.length} mensagens válidas para ${cacheKey}`);
        return sorted;
      }
      return [];
    } catch (error) {
      debug.liveConversationService('⚠️ Erro ao carregar cache:', error);
      return [];
    }
  }

  /**
   * Filtrar mensagens por instância usando metadata armazenada
   */
  private static filterMessagesByInstance(messages: LiveMsg[], instance: string): LiveMsg[] {
    try {
      // Buscar metadados de instância das mensagens
      const instanceMetadata = localStorage.getItem(`wa:instance-metadata:${instance}`);
      if (!instanceMetadata) {
        // Se não há metadata, assumir que todas as mensagens são válidas (compatibilidade)
        return messages;
      }
      
      const metadata = JSON.parse(instanceMetadata);
      const validMessageIds = new Set(metadata.messageIds || []);
      
      // Filtrar apenas mensagens que pertencem a esta instância
      return messages.filter(msg => {
        const msgId = (msg as unknown).msgId || (msg as unknown).id;
        return !msgId || validMessageIds.has(msgId);
      });
    } catch (error) {
      debug.liveConversationService('⚠️ Erro ao filtrar mensagens por instância:', error);
      return messages; // Retornar todas se houver erro
    }
  }

  /**
   * Atualizar metadados de instância para rastreamento de mensagens
   */
  private static updateInstanceMetadata(instance: string, messages: LiveMsg[]): void {
    try {
      const metadataKey = `wa:instance-metadata:${instance}`;
      const existingMetadata = localStorage.getItem(metadataKey);
      const metadata = existingMetadata ? JSON.parse(existingMetadata) : { messageIds: [] };
      
      // Adicionar IDs das novas mensagens
      const newMessageIds = messages.map(msg => (msg as unknown).msgId || (msg as unknown).id).filter(Boolean);
      const allMessageIds = [...new Set([...metadata.messageIds, ...newMessageIds])];
      
      // Limitar a 10000 IDs para evitar crescimento excessivo
      const limitedIds = allMessageIds.slice(-10000);
      
      const updatedMetadata = {
        messageIds: limitedIds,
        lastUpdated: Date.now(),
        instance
      };
      
      localStorage.setItem(metadataKey, JSON.stringify(updatedMetadata));
      
      debug.liveConversationService('Metadados de instância atualizados', { 
        instance, 
        newMessagesCount: newMessageIds.length,
        totalTrackedIds: limitedIds.length 
      });
    } catch (error) {
      debug.liveConversationService('⚠️ Erro ao atualizar metadados de instância:', error);
    }
  }

   /**
    * Carregar mensagens da Evolution API
    * 
    * ⚠️ ATENÇÃO: Esta função foi corrigida em Janeiro 2025 devido a mudança na estrutura da API
    * 
    * ESTRUTURAS DE RESPOSTA DA EVOLUTION API:
    * 
    * 1. ESTRUTURA NOVA (atual):
    *    {
    *      success: true,
    *      data: {
    *        messages: {
    *          records: Message[],  // ← MENSAGENS AQUI
    *          pages: number,
    *          total: number
    *        }
    *      }
    *    }
    * 
    * 2. ESTRUTURA ANTIGA (fallback):
    *    {
    *      messages: Message[]     // ← MENSAGENS DIRETAS
    *    }
    * 
    * COMO IDENTIFICAR PROBLEMAS:
    * - Verificar logs: " Estrutura detalhada da resposta:"
    * - Se messagesLength: 0 = problema de parsing
    * - Se messagesType: "object" = não é array, precisa acessar .records
    * 
    * SINTOMAS DO PROBLEMA ORIGINAL:
    * - Mensagens aparecendo como IDs
    * - Contador sempre = 0
    * - API retorna 200 mas dados não processados
    */
   private static async loadFromAPI(
     instance: string, 
     jid: string, 
     limit: number
   ): Promise<LiveMsg[]> {
    try {
      debug.api('Chamando API findMessages', { instance, jid, limit });
      const response = await findMessages(instance, jid, { limit });
      
      // 🔍 DEBUG DETALHADO: Log completo da resposta
      debug.api('📥 Resposta completa da API findMessages', { 
        responseType: typeof response,
        isArray: Array.isArray(response),
        responseLength: Array.isArray(response) ? response.length : 'N/A',
        hasMessages: !!response?.messages, 
        messageCount: response?.messages?.length || 0,
        responseKeys: response && typeof response === 'object' ? Object.keys(response) : 'N/A',
        response: response 
      });
      
      // 🔍 DEBUG DETALHADO: Verificar estrutura da resposta
      debug.api('🔍 Estrutura detalhada da resposta:', {
        responseType: typeof response,
        responseKeys: response ? Object.keys(response) : 'null',
        hasData: !!response?.data,
        dataKeys: response?.data ? Object.keys(response.data) : 'null',
        hasMessages: !!response?.data?.messages,
        messagesType: typeof response?.data?.messages,
        messagesLength: response?.data?.messages?.length || 0,
        sampleMessage: response?.data?.messages?.[0] || null
      });
      
      let messageList = [];
      
       // 🔍 NOVA LÓGICA: Verificar estrutura {success, data, stats}
       if (response?.success && response?.data?.messages) {
         debug.api('✅ Usando estrutura success/data/messages');
         
         // ✅ CORREÇÃO CRÍTICA (Janeiro 2025):
         // PROBLEMA: A Evolution API mudou a estrutura de resposta
         // ANTES: response.data.messages era um array direto
         // AGORA: response.data.messages é um objeto com {records: [], pages: number, total: number}
         // 
         // SINTOMAS DO PROBLEMA:
         // - Mensagens aparecendo como IDs em vez do texto
         // - Contador de mensagens sempre = 0
         // - API retornando 200 mas dados não processados
         //
         // SOLUÇÃO: Acessar response.data.messages.records em vez de response.data.messages
         if (response.data.messages.records && Array.isArray(response.data.messages.records)) {
           messageList = response.data.messages.records;
           debug.api('✅ Usando response.data.messages.records:', {
             recordsLength: response.data.messages.records.length,
             pages: response.data.messages.pages,
             total: response.data.messages.total
           });
         } else {
           // Fallback para estrutura antiga (compatibilidade)
           messageList = response.data.messages;
           debug.api('⚠️ Usando fallback response.data.messages direto');
         }
      } else if (Array.isArray(response?.messages)) {
        debug.api('✅ Usando response.messages (array direto)');
        messageList = response.messages;
      } else if (Array.isArray(response)) {
        debug.api('✅ Usando response como array direto', {
          arrayLength: response.length,
          sampleItem: response[0] || null
        });
        messageList = response;
      } else if (response?.messages?.records) {
        debug.api('✅ Usando response.messages.records');
        messageList = response.messages.records;
      } else if (response?.messages) {
        debug.api('✅ Usando Object.values(response.messages)');
        messageList = Object.values(response.messages);
      } else {
        debug.api('⚠️ Nenhuma estrutura de mensagens encontrada na resposta');
      }
      
      debug.api('📝 Mensagens extraídas:', {
        messageListLength: messageList.length,
        messageListType: typeof messageList,
        isArray: Array.isArray(messageList),
        sampleMessage: messageList[0] || null
      });

      // Limitar e mapear mensagens
      const recentMessages = messageList.slice(-limit);
      debug.api('📝 Mensagens recentes (limitadas):', {
        recentMessagesLength: recentMessages.length,
        limit,
        sampleRecent: recentMessages[0] || null
      });
      
      const liveMsgs = mapToLiveMsgs(instance, jid, recentMessages ?? []);
      debug.api('📝 Mensagens mapeadas para LiveMsg:', {
        liveMsgsLength: liveMsgs.length,
        sampleLiveMsg: liveMsgs[0] || null,
        jid,
        instance,
        inputLength: recentMessages.length
      });
      
      // 🔧 CORREÇÃO: Se não há mensagens mapeadas mas havia mensagens na entrada,
      // pode ser um problema no mapeamento. Logar detalhes.
      if (liveMsgs.length === 0 && recentMessages.length > 0) {
        debug.api('⚠️ ATENÇÃO: Mensagens não foram mapeadas!', {
          recentMessagesSample: recentMessages[0],
          jid,
          instance
        });
      }
      
      // sanitização: manter apenas mensagens do JID solicitado
      // 🔧 CORREÇÃO: Normalizar JID para comparação (remover sufixos @s.whatsapp.net, etc)
      const normalizeJid = (jid: string) => jid?.split('@')[0] || jid;
      const requestedJidNormalized = normalizeJid(jid);
      const filteredMsgs = liveMsgs.filter((m) => {
        const msgJidNormalized = normalizeJid(m.remoteJid || '');
        return msgJidNormalized === requestedJidNormalized || m.remoteJid === jid;
      });
      debug.api('📝 Mensagens após filtro JID:', {
        filteredLength: filteredMsgs.length,
        originalLength: liveMsgs.length,
        jid,
        sampleFiltered: filteredMsgs[0] || null
      });
      
      // A API já vem em ordem cronológica, manter assim
      const sorted = sortMessagesChronologically(filteredMsgs);
      
      debug.liveConversationService('📝 API processada', { 
        messageCount: sorted.length, 
        jid,
        firstMessage: sorted[0]?.msgId?.slice(-6),
        lastMessage: sorted[sorted.length - 1]?.msgId?.slice(-6)
      });
      
      // Debug: verificar timestamps
      if (sorted.length > 0) {
        debug.liveConversationService('🕐 Timestamps das primeiras mensagens', sorted.slice(0, 3).map(m => ({ 
          id: m.msgId?.slice(-6), 
          time: new Date(m.waTs || 0).toLocaleTimeString() 
        })));
      }
      
       return sorted;
       
     } catch (error) {
       debug.liveConversationService('⚠️ Erro ao carregar da API:', {
         error: error.message,
         stack: error.stack,
         instance,
         jid,
         limit
       });
       return [];
     }
   }
   
   /*
    * 🔧 CHECKLIST PARA FUTURAS CORREÇÕES DE API:
    * 
    * Se mensagens não estão carregando, verificar:
    * 
    * 1. Logs no console:
    *    - " Estrutura detalhada da resposta:" → verificar estrutura
    *    - "📝 Mensagens extraídas:" → verificar se messageListLength > 0
    * 
    * 2. Se messageListLength = 0:
    *    - Verificar se response.data.messages.records existe
    *    - Verificar se é um array
    *    - Comparar com estruturas documentadas acima
    * 
    * 3. Se mensagens aparecem como IDs:
    *    - Problema no mapToLiveMsgs() ou detectType()
    *    - Verificar se tipos de mensagem estão sendo reconhecidos
    * 
    * 4. Para debugar:
    *    - Adicionar console.log da estrutura completa da resposta
    *    - Verificar se a API mudou a estrutura
    *    - Testar com diferentes tipos de mensagem
    */

  /**
   * Expor leitura do cache de forma pública (ordenado cronologicamente)
   * Agora com suporte a cache separado por instância
   */
  static async getCachedMessages(jid: string, limit = 200, instance?: string): Promise<LiveMsg[]> {
    // Se instância fornecida, usar cache específico da instância
    const cacheKey = instance ? `${instance}:${jid}` : jid;
    const cached = await this.loadFromCache(cacheKey, limit);
    return cached;
  }

  /**
   * Limpar cache de uma conversa específica ou de uma instância inteira
   */
  static async clearCache(instance: string, jid?: string): Promise<void> {
    try {
      if (jid) {
        // Limpar cache específico da conversa
        const cacheKey = `${instance}:${jid}`;
        await this.clearCacheByKey(cacheKey);
        debug.liveConversationService('Cache limpo para conversa específica', { instance, jid, cacheKey });
      } else {
        // Limpar todos os caches da instância
        await this.clearCacheByInstance(instance);
        debug.liveConversationService('Cache limpo para toda a instância', { instance });
      }
      
      // ✨ NOVO: Limpar também o cache global de mídia
      if (!jid) {
        // Se limpando instância inteira, limpar todo o cache de mídia
        mediaCache.clear();
        debug.liveConversationService('Cache de mídia completamente limpo', { instance });
      } else {
        // Se limpando conversa específica, fazer limpeza seletiva do cache seria complexo
        // Por enquanto, fazer cleanup geral para liberar memória
        mediaCache.cleanup();
        debug.liveConversationService('Cleanup do cache de mídia executado', { instance, jid });
      }
    } catch (error) {
      debug.liveConversationService('❌ Erro ao limpar cache:', error);
    }
  }

  /**
   * Limpar cache por chave específica
   */
  private static async clearCacheByKey(cacheKey: string): Promise<void> {
    // Extrair o JID da chave de cache (formato: instance:jid)
    const parts = cacheKey.split(':');
    if (parts.length >= 2) {
      const jid = parts.slice(1).join(':'); // Reconstrói o JID que pode conter ':'
      
      // Limpar mensagens do IndexedDB para este JID específico
              const { clearByJid } = await import('./idb');
      await clearByJid(jid);
    }
    
    // Limpar também do localStorage
    localStorage.removeItem(`wa:cache:${cacheKey}`);
  }

  /**
   * Limpar cache por instância
   */
  private static async clearCacheByInstance(instance: string): Promise<void> {
    // Limpar todo o IndexedDB (já que não temos separação por instância ainda)
    const { clearAll } = await import('./idb');
    await clearAll();
    
    // Limpar localStorage relacionado à instância
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.includes(`wa:cache:${instance}:`) || 
          key.includes(`wa:jid-map:${instance}`) ||
          key.includes(`wa:instance-metadata:${instance}`)) {
        localStorage.removeItem(key);
      }
    });
  }

  /**
   * Carregar mensagens mais antigas a partir de um timestamp de corte (paginado)
   */
  static async loadOlderMessages(jid: string, beforeTimestampMs: number, pageSize = 50, instance?: string): Promise<LiveMsg[]> {
    try {
      // Usar JID puro para buscar no IndexedDB (a separação por instância será implementada futuramente)
      const cached = await getByJidDesc(jid, 2000);
      const chronological = sortMessagesChronologically(cached as LiveMsg[]);
      const older = chronological.filter(m => {
        const ts = (m as unknown)?.waTs || (m as unknown)?.timestamp || 0;
        const ms = typeof ts === 'number' ? ts : new Date(ts || 0).getTime();
        return ms < beforeTimestampMs;
      });
      
      debug.liveConversationService('Carregando mensagens mais antigas', { 
        jid, 
        instance, 
        beforeTimestampMs, 
        foundOlder: older.length,
        pageSize 
      });
      
      // ⚠️ CORREÇÃO: só retorna se há mensagens mais antigas
      if (older.length === 0) {
        debug.liveConversationService('🛑 Sem mensagens mais antigas - parando carregamento', { jid, instance });
        return [];
      }
      
      return older.slice(-pageSize);
    } catch (e) {
      debug.liveConversationService('⚠️ Falha ao carregar older do cache:', e);
      return [];
    }
  }

  /**
   * 🆕 Carregar mensagens mais recentes a partir de um timestamp (para polling)
   */
  static async loadNewerMessages(jid: string, afterTimestampMs: number, pageSize = 10, instance?: string): Promise<LiveMsg[]> {
    try {
      // Usar JID puro para buscar no IndexedDB
      const cached = await getByJidDesc(jid, 1000);
      const chronological = sortMessagesChronologically(cached as LiveMsg[]);
      const newer = chronological.filter(m => {
        const ts = (m as unknown)?.waTs || (m as unknown)?.timestamp || 0;
        const ms = typeof ts === 'number' ? ts : new Date(ts || 0).getTime();
        return ms > afterTimestampMs;
      });
      
      debug.liveConversationService('Carregando mensagens mais recentes (polling)', { 
        jid, 
        instance, 
        afterTimestampMs, 
        foundNewer: newer.length,
        pageSize 
      });
      
      // Retorna as mais recentes primeiro, limitado pelo pageSize
      return newer.slice(0, pageSize);
    } catch (e) {
      debug.liveConversationService('⚠️ Falha ao carregar newer do cache:', e);
      return [];
    }
  }

  /**
   * Último timestamp presente no cache (ms)
   */
  private static getLatestTimestampMs(messages: LiveMsg[]): number {
    if (!messages || messages.length === 0) return 0;
    const last = messages[messages.length - 1];
    const ts = (last as unknown)?.waTs || (last as unknown)?.timestamp || 0;
    const ms = typeof ts === 'number' ? ts : new Date(ts || 0).getTime();
    return Number.isFinite(ms) ? ms : 0;
  }

  /**
   * Obtém o último timestamp da lista de chats persistida (ms)
   * ✅ CORREÇÃO: Buscar da base de dados se não encontrar no localStorage
   */
  private static async getChatsListLastMessageTimeMs(instance: string, jid: string): Promise<number> {
    try {
      // 1. Tentar buscar do localStorage primeiro
      const key = `wa:chats:${instance}`;
      const raw = localStorage.getItem(key);
      if (raw) {
        const list = JSON.parse(raw) as unknown[];
        if (Array.isArray(list)) {
          const item = list.find((c: unknown) => c?.remoteJid === jid || c?.jid === jid);
          if (item?.lastMessageTime) {
            const t = item.lastMessageTime;
            if (typeof t === 'number') return t;
            const ms = new Date(t).getTime();
            if (Number.isFinite(ms)) return ms;
          }
        }
      }
      
      // 2. ✅ NOVO: Se não encontrou no localStorage, buscar da base de dados
      try {
        const { supabase } = await import('@/integrations/supabase/client');
        const { data, error } = await supabase
          .from('mod_comercial_atendimento_chat_conversations')
          .select('last_message_at')
          .eq('wa_instance_name', instance)
          .eq('wa_remote_jid', jid)
          .single();
        
        if (!error && data?.last_message_at) {
          const ms = new Date(data.last_message_at).getTime();
          return Number.isFinite(ms) ? ms : 0;
        }
      } catch (dbError) {
        debug.cache('Erro ao buscar timestamp da base de dados:', dbError);
      }
      
      return 0;
    } catch {
      return 0;
    }
  }

  /**
   * Combinar mensagens do cache e API, removendo duplicatas
   * ✅ CORREÇÃO: Usar fallback de ID para mensagens sem msgId
   */
  private static combineMessages(cached: LiveMsg[], api: LiveMsg[]): LiveMsg[] {
    // Usar Map para remover duplicatas baseado no msgId OU fallback
    const messageMap = new Map<string, LiveMsg>();
    
    // Função para gerar ID único com fallback
    const getMessageId = (msg: LiveMsg): string => {
      if (msg.msgId) return msg.msgId;
      // Fallback: criar ID baseado em timestamp + remoteJid + texto
      const ts = (msg as unknown)?.waTs || (msg as unknown)?.timestamp || Date.now();
      const text = (msg as unknown)?.text || '';
      return `${msg.remoteJid || 'unknown'}-${ts}-${text.substring(0, 20)}`;
    };
    
    // Adicionar mensagens do cache
    cached.forEach(msg => {
      const id = getMessageId(msg);
      messageMap.set(id, msg);
    });
    
    // Adicionar mensagens da API (sobrescreve cache se houver duplicata)
    api.forEach(msg => {
      const id = getMessageId(msg);
      messageMap.set(id, msg);
    });
    
    // Converter de volta para array e ordenar cronologicamente
    const combined = Array.from(messageMap.values());
    return sortMessagesChronologically(combined);
  }

  /**
   * Salvar mensagens no cache
   */
  private static async saveToCache(messages: LiveMsg[]): Promise<void> {
    if (messages.length === 0) return;
    
    try {
      // Usar microtask para não bloquear UI
      queueMicrotask(async () => {
        try {
          await putMany(messages);
          debug.liveConversationService('💾 Cache atualizado', { 
            messageCount: messages.length
          });
        } catch (error) {
          debug.liveConversationService("⚠️ IDB falhou:", error);
        }
      });
    } catch (error) {
      debug.liveConversationService('⚠️ Erro ao salvar cache:', error);
    }
  }

  /**
   * Limpar estado de conversa
   */
  static clearConversationState(): LiveConversationState {
    return {
      messages: [],
      loading: false,
      selected: null,
      hasMoreMessages: false
    };
  }

  /**
   * Validar seleção de conversa
   */
  static validateSelection(selection: ConversationSelection | null): boolean {
    return !!(selection?.instance && selection?.jid);
  }

   /**
    * Obter ID único da conversa
    */
   static getConversationId(instance: string, jid: string): string {
     return `${instance}:${jid}`;
   }

   /**
    * 🧹 Inicializar limpeza periódica automática
    * Executa limpeza a cada 30 minutos para manter o sistema otimizado
    */
   static startPeriodicCleanup(): void {
     if (this.cleanupInterval) {
       debug.liveConversationService('⚠️ Limpeza periódica já está ativa');
       return;
     }

     this.cleanupInterval = setInterval(async () => {
       try {
         debug.liveConversationService('🧹 Iniciando limpeza periódica automática');
         
         // 1. Limpar mensagens antigas do IndexedDB (mais de 7 dias)
         const { clearOldMessages } = await import('./idb');
         await clearOldMessages(7);
         
         // 2. Limpar mídia descriptografada antiga
         const { clearOldDecryptedMedia } = await import('./idb');
         await clearOldDecryptedMedia(3, 50);
         
         // 3. Limpar metadados antigos do localStorage
         this.cleanupOldMetadata();
         
         // 4. Limpar cache de mídia em memória
         mediaCache.cleanup();
         
         debug.liveConversationService('✅ Limpeza periódica concluída');
       } catch (error) {
         debug.liveConversationService('❌ Erro na limpeza periódica:', error);
       }
     }, 30 * 60 * 1000); // 30 minutos

     debug.liveConversationService('🚀 Limpeza periódica iniciada (30 min)');
   }

   /**
    * 🛑 Parar limpeza periódica automática
    */
   static stopPeriodicCleanup(): void {
     if (this.cleanupInterval) {
       clearInterval(this.cleanupInterval);
       this.cleanupInterval = null;
       debug.liveConversationService('🛑 Limpeza periódica parada');
     }
   }

   /**
    * 🗑️ Limpar metadados antigos do localStorage
    */
   private static cleanupOldMetadata(): void {
     try {
       const now = Date.now();
       const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 dias
       
       // Limpar metadados de instância antigos
       const keys = Object.keys(localStorage);
       let cleaned = 0;
       
       keys.forEach(key => {
         if (key.startsWith('wa:instance-metadata:')) {
           try {
             const data = JSON.parse(localStorage.getItem(key) || '{}');
             if (data.lastUpdated && (now - data.lastUpdated) > maxAge) {
               localStorage.removeItem(key);
               cleaned++;
             }
           } catch (error) {
             // Se não conseguir parsear, remover mesmo assim
             localStorage.removeItem(key);
             cleaned++;
           }
         }
       });
       
       if (cleaned > 0) {
         debug.liveConversationService('🗑️ Metadados antigos removidos:', { cleaned });
       }
     } catch (error) {
       debug.liveConversationService('⚠️ Erro ao limpar metadados:', error);
     }
   }
 }




