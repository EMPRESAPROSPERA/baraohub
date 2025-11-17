import { LiveMsg } from "@/modules/crm/comercial/atendimento/whatsapp-live/types/LiveMsg";
import { getByJidDesc, putMany } from "../services/idb";
import { findMessages, mapToLiveMsgs } from "../services/bootstrap";
import { ConversationSelection, LiveConversationState } from "../types";
import { sortMessagesChronologically, filterMessagesByJid } from "../utils";
import { debug } from '@/core/modules/debug-control';
import { mediaCache } from "../utils/mediaCache";

export class LiveConversationService {
  private static lastFetchMsByKey: Map<string, number> = new Map();
  private static cleanupInterval: NodeJS.Timeout | null = null;
  /**
   * Carregar mensagens de uma conversa específica
   */
  static async loadConversation(
    instance: string, 
    jid: string,
    limit: number = 50
  ): Promise<LiveMsg[]> {
    debug.liveConversationService('Carregando conversa específica', { instance, jid, limit });
    
    try {
      // 1. Tentar carregar do cache local primeiro (separado por instância)
      const cacheKey = `${instance}:${jid}`;
      const cachedMessages = await this.loadFromCache(cacheKey, limit);
      
      const cachedLatestTs = this.getLatestTimestampMs(cachedMessages);
      const chatsLastTs = await this.getChatsListLastMessageTimeMs(instance, jid);
      const isUpToDate = cachedMessages.length > 0 && (!!chatsLastTs ? cachedLatestTs >= chatsLastTs : false);
      
      const key = this.getConversationId(instance, jid);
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

      // 2b. Buscar do Supabase
      const apiMessages = await this.loadFromAPI(instance, jid, limit);
      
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
        jid 
      });
      return allMessages;
      
    } catch (error) {
      debug.liveConversationService('❌ Erro ao carregar conversa:', {
        error: error.msg_content,
        stack: error.stack,
        instance,
        jid,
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
        const msgId = (msg as any).msgId || (msg as any).id;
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
      const newMessageIds = messages.map(msg => (msg as any).msgId || (msg as any).id).filter(Boolean);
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
      debug.api('Buscando mensagens do Supabase', { instance, jid, limit });
      
      // Buscar DIRETO do Supabase
      const { supabase } = await import('@/integrations/supabase/client');
      
      // 1. BUSCAR CONVERSA
      const { data: conversation } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('id')
        .eq('wa_instance_name', instance)
        .eq('wa_remote_jid', jid)
        .single();
      
      if (!conversation) {
        debug.api('Conversa não encontrada no Supabase', { instance, jid });
        return [];
      }
      
      // 2. BUSCAR MENSAGENS (view canônica, com aliases wa_message_id/wa_timestamp)
      const { data: supabaseMessages, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .select('*')
        .eq('conversation_id', conversation.id)
        .order('wa_timestamp', { ascending: true, nullsFirst: false })
        .limit(limit);
      
      if (error) {
        debug.api('Erro ao buscar mensagens do Supabase', { error });
        throw error;
      }
      
      debug.api('Mensagens carregadas do Supabase', { count: supabaseMessages?.length || 0 });
      
      // 3. MAPEAR para LiveMsg
      const liveMsgs: LiveMsg[] = (supabaseMessages || []).map((msg: any) => {
        // ✅ CORREÇÃO: Parser correto de timestamp usando apenas campos canônicos
        const tsCandidate = msg.wa_timestamp;
        let timestampMs = 0;
        if (tsCandidate) {
          const ts = Number(tsCandidate);
          timestampMs = ts.toString().length <= 10 ? ts * 1000 : ts;
        }

        return {
          instance,
          msgId: msg.wa_message_id || msg.id,
          remoteJid: jid,
          direction: msg.sender_type === 'agent' ? 'out' : 'in',
          messageType: msg.msg_type || 'text',
          text: msg.msg_content,
          mediaUrl: msg.media_url || null,
          waTs: timestampMs > 0
            ? new Date(timestampMs).toISOString()
            : msg.timestamp,
          raw: {
            ...msg,
            // Preservar crypto_metadata do Supabase para descriptografia
            crypto_metadata: msg.crypto_metadata || null
          }
        };
      });
      
      debug.api('Mensagens mapeadas para LiveMsg', { count: liveMsgs.length });
      return liveMsgs;
      
      // ❌ CÓDIGO ANTIGO - Evolution API não filtra por JID
      /* 
      const response = await findMessages(instance, jid, { limit });
      
      console.log('🔍📡 RESPOSTA COMPLETA DA API:', JSON.stringify(response, null, 2));
      debug.api('Resposta da API', { 
        hasMessages: !!response?.messages, 
        messageCount: response?.messages?.length || 0,
        response: response 
      });
      
      // 🔍 DEBUG DETALHADO: Verificar estrutura da resposta
      console.log('🔍📡 Estrutura detalhada:', {
        responseType: typeof response,
        responseKeys: response ? Object.keys(response) : 'null',
        hasData: !!response?.data,
        dataKeys: response?.data ? Object.keys(response.data) : 'null',
        hasMessages: !!response?.data?.messages,
        messagesType: typeof response?.data?.messages,
        messagesKeys: response?.data?.messages ? Object.keys(response.data.messages) : 'null',
        messagesLength: response?.data?.messages?.length || 0,
        messagesRecordsLength: response?.data?.messages?.records?.length || 0,
        sampleMessage: response?.data?.messages?.[0] || null,
        sampleRecord: response?.data?.messages?.records?.[0] || null
      });
      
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
         console.log('🔍📡 Entrando no bloco success/data/messages');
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
           console.log('🔍📡 Usando .records, encontrou:', response.data.messages.records.length, 'mensagens');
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
        debug.api('✅ Usando response como array direto');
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

      // 🔧 FIX CRÍTICO: Filtrar ANTES de limitar
      // Problema: messageList tem mensagens de TODOS os JIDs
      // Precisamos filtrar primeiro, depois pegar as mais recentes
      console.log('🔍📡 MessageList ANTES do filtro:', {
        totalCount: messageList.length,
        requestedJid: jid,
        sampleJids: messageList.slice(0, 5).map((m: any) => m.key?.remoteJid)
      });
      
      // FILTRAR primeiro por JID
      const messagesForThisJid = messageList.filter((m: any) => {
        const remoteJid = m?.key?.remoteJid;
        return remoteJid === jid;
      });
      
      console.log('🔍📡 Mensagens APÓS filtro por JID:', {
        filteredCount: messagesForThisJid.length,
        requestedJid: jid,
        wasFiltered: messagesForThisJid.length !== messageList.length
      });
      
      // Agora sim, limitar às mais recentes
      const recentMessages = messagesForThisJid.slice(-limit);
      console.log('🔍📡 Mensagens recentes (limitadas):', {
        recentCount: recentMessages.length,
        limit
      });
      
      debug.api('📝 Mensagens recentes (limitadas):', {
        recentMessagesLength: recentMessages.length,
        limit,
        sampleRecent: recentMessages[0] || null
      });
      
      const liveMsgs = mapToLiveMsgs(instance, jid, recentMessages ?? []);
      console.log('🔍📡 Mensagens mapeadas para LiveMsg:', liveMsgs.length);
      
      debug.api('📝 Mensagens mapeadas para LiveMsg:', {
        liveMsgsLength: liveMsgs.length,
        sampleLiveMsg: liveMsgs[0] || null,
        jid,
        instance
      });
      
      // ✅ Já filtrado antes, não precisa filtrar novamente
      // A API já vem em ordem cronológica, manter assim
      const sorted = sortMessagesChronologically(liveMsgs);
      
      console.log('🔍📡 RESULTADO FINAL loadFromAPI:', sorted.length, 'mensagens para JID', jid);
      console.log('🔍📡 Todas as mensagens finais:', sorted.map((m: any) => ({
        msgId: m.msgId?.slice(-10),
        text: (m.text || '').substring(0, 40),
        type: m.messageType,
        timestamp: m.waTs
      })));
      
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
      
      console.log('🔍📡 ==================== FIM API ====================');
       return sorted;
      */
       
     } catch (error) {
       debug.liveConversationService('⚠️ Erro ao carregar da API:', {
         error: error.msg_content,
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
      const { clearByJid } = await import('../../../whatsapp-live/services/idb');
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
    const { clearAll } = await import('../../../whatsapp-live/services/idb');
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
        const ts = (m as any)?.waTs || (m as any)?.timestamp || 0;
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
        const ts = (m as any)?.waTs || (m as any)?.timestamp || 0;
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
    const ts = (last as any)?.waTs || (last as any)?.timestamp || 0;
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
        const list = JSON.parse(raw) as any[];
        if (Array.isArray(list)) {
          const item = list.find((c: any) => c?.remoteJid === jid || c?.jid === jid);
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
        
        if (!error && data?.conv_last_message_at) {
          const ms = new Date(data.conv_last_message_at).getTime();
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
   * 🔧 FIX: Incluir TODAS as mensagens, não só as com msgId
   */
  private static combineMessages(cached: LiveMsg[], api: LiveMsg[]): LiveMsg[] {
    // Usar Map para remover duplicatas baseado no msgId OU fallback
    const messageMap = new Map<string, LiveMsg>();
    let fallbackIdCounter = 0;
    
    // Função para gerar ID único de fallback
    const getMessageId = (msg: LiveMsg): string => {
      if (msg.msgId) return msg.msgId;
      
      // Fallback: timestamp + texto + direção
      const timestamp = (msg as any).waTs || (msg as any).timestamp || Date.now();
      const text = ((msg as any).text || '').substring(0, 50);
      const direction = (msg as any).direction || 'unknown';
      return `fallback_${timestamp}_${text}_${direction}_${fallbackIdCounter++}`;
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
    
    debug.liveConversationService('🔄 Mensagens combinadas:', {
      cachedCount: cached.length,
      apiCount: api.length,
      combinedCount: combined.length,
      withMsgId: combined.filter(m => m.msgId).length,
      withoutMsgId: combined.filter(m => !m.msgId).length
    });
    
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
         const { clearOldMessages } = await import('../../../whatsapp-live/services/idb');
         await clearOldMessages(7);
         
         // 2. Limpar mídia descriptografada antiga
         const { clearOldDecryptedMedia } = await import('../../../whatsapp-live/services/idb');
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


