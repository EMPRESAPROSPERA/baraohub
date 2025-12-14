import { supabase } from '@/integrations/supabase/client';
import { debug } from '@/core/modules/debug-control';
import { HybridCircuitBreakers } from './CircuitBreaker';
import { NetworkUtils } from './NetworkUtils';
import { MessageValidator } from './MessageValidator';
import { HealthChecker } from './HealthChecker';

// Interface para Evolution API
interface EvolutionMessage {
  id: string;
  key: {
    id: string;
    remoteJid: string;
    fromMe: boolean;
  };
  message: unknown;
  messageTimestamp: number;
  pushName?: string;
  messageType: string;
  mediaUrl?: string;
  mediaKey?: string;
  mimetype?: string;
  fileName?: string;
  fileLength?: number;
  width?: number;
  height?: number;
  duration?: number;
}

// Interface para Evolution API response
interface EvolutionApiResponse {
  data: EvolutionMessage[];
  total: number;
  hasMore: boolean;
}

export interface WhatsAppMessage {
  id: string;
  conversation_id: string;
  message: string;
  sender_type: 'client' | 'agent';
  sender_name: string | null;
  timestamp: string;
  wa_timestamp: number | null; // Campo canônico
  wa_message_id: string | null; // Campo canônico
  
  // Campos de mídia
  media_url: string | null;
  media_type: string | null;
  media_filename: string | null;
  media_size: number | null;
  has_media: boolean | null;
  media_key: string | null;
  decrypted_url: string | null;
  is_decrypted: boolean | null;
  mimetype: string | null;
  width: number | null;
  height: number | null;
  duration: number | null;
  
  // Campos de controle
  message_type: string | null;
  attachments: unknown;
  from_agent: boolean | null;
  sent_via: string | null;
  is_read: boolean | null;
  is_delivered: boolean | null;
  message_status: string | null;
  
  // Campos extras
  contact_info: unknown;
  location: unknown;
  mentions: unknown;
  reactions: unknown;
  reply_context: unknown;
  crypto_metadata: unknown;
  
  // Campos de sincronização
  _last_sync?: string;
  _source?: 'supabase' | 'indexeddb' | 'hybrid';
}

export class HybridMessageService {
  private static readonly DB_NAME = 'WhatsAppMessagesDB';
  private static readonly DB_VERSION = 1;
  private static readonly STORES = {
    MESSAGES: 'messages',
    CONVERSATIONS: 'conversations',
    SYNC_STATUS: 'sync_status'
  };

  // Cache de configuração da instância
  private static instanceConfigCache = new Map<string, {
    data: unknown;
    timestamp: number;
    ttl: number;
  }>();

  /**
   * Buscar configuração da instância com cache e fallback
   */
  private static async getInstanceConfig(instanceName: string): Promise<unknown> {
    const cacheKey = instanceName;
    const cached = this.instanceConfigCache.get(cacheKey);
    
    // 1. Verificar cache primeiro
    if (cached && (Date.now() - cached.timestamp) < cached.ttl) {
      debug.liveConversation('✅ Configuração da instância obtida do cache', { instanceName });
      return cached.data;
    }
    
    // 2. Buscar do Supabase com Circuit Breaker
    return await HybridCircuitBreakers.supabase.execute(
      async () => {
        const { data, error } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .select('*')
          .eq('instance_name', instanceName)
          .eq('is_active', true)
          .maybeSingle();
          
        if (error) {
          throw new Error(`Erro ao buscar instância: ${error.message}`);
        }
        
        if (!data) {
          throw new Error(`Instância ${instanceName} não encontrada ou inativa`);
        }
        
        // Validar configuração
        if (!data.api_url || !data.api_key) {
          throw new Error(`Configuração incompleta para instância ${instanceName}`);
        }
        
        return data;
      },
      async () => {
        // Fallback: usar configuração padrão ou erro mais específico
        throw new Error(`Configuração da instância ${instanceName} não disponível - todas as fontes falharam`);
      },
      `getInstanceConfig-${instanceName}`
    ).then(data => {
      // 3. Cachear por 5 minutos
      this.instanceConfigCache.set(cacheKey, {
        data,
        timestamp: Date.now(),
        ttl: 300000 // 5 minutos
      });
      
      debug.liveConversation('✅ Configuração da instância obtida e cacheada', { 
        instanceName,
        api_url: data.api_url,
        has_api_key: !!data.api_key
      });
      
      return data;
    });
  }

  /**
   * 🔧 Resolver conversation_id (UUID) a partir de diferentes formatos
   * 
   * Aceita:
   * - UUID válido: retorna diretamente
   * - whatsapp_id (formato: instance|jid): busca no banco
   * - id da conversa: busca no banco
   * 
   * @param conversationIdentifier - Pode ser UUID, whatsapp_id, ou id da conversa
   * @returns UUID da conversa ou null se não encontrado
   */
  private static async resolveConversationId(conversationIdentifier: string): Promise<string | null> {
    // Verificar se já é um UUID válido
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(conversationIdentifier)) {
      debug.liveConversation('✅ conversationId já é UUID válido', { conversationIdentifier });
      return conversationIdentifier;
    }

    try {
      debug.liveConversation('🔍 Resolvendo conversationId do banco', { conversationIdentifier });
      
      // Tentar buscar por whatsapp_id primeiro (formato mais comum: instance|jid)
      const { data: conversationByWhatsappId, error: errorWhatsappId } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('id')
        .eq('whatsapp_id', conversationIdentifier)
        .maybeSingle();

      if (!errorWhatsappId && conversationByWhatsappId?.id) {
        debug.liveConversation('✅ conversationId resolvido por whatsapp_id', {
          conversationIdentifier,
          resolvedId: conversationByWhatsappId.id
        });
        return conversationByWhatsappId.id;
      }

      // Tentar buscar por id (caso seja um id diferente)
      const { data: conversationById, error: errorById } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('id')
        .eq('id', conversationIdentifier)
        .maybeSingle();

      if (!errorById && conversationById?.id) {
        debug.liveConversation('✅ conversationId encontrado por id', {
          conversationIdentifier,
          resolvedId: conversationById.id
        });
        return conversationById.id;
      }

      // Tentar buscar por contact_phone (caso seja um número de telefone)
      if (/^\d+$/.test(conversationIdentifier)) {
        const { data: conversationByPhone, error: errorByPhone } = await supabase
          .from('mod_comercial_atendimento_chat_conversations')
          .select('id')
          .eq('contact_phone', conversationIdentifier)
          .order('last_message_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!errorByPhone && conversationByPhone?.id) {
          debug.liveConversation('✅ conversationId resolvido por contact_phone', {
            conversationIdentifier,
            resolvedId: conversationByPhone.id
          });
          return conversationByPhone.id;
        }
      }

      debug.liveConversation('⚠️ conversationId não encontrado no banco', { conversationIdentifier });
      return null;
    } catch (error) {
      debug.liveConversation('❌ Erro ao resolver conversationId', { conversationIdentifier, error });
      return null;
    }
  }

  /**
   * 🔧 Obter whatsapp_id (JID) da conversa a partir do UUID
   * 
   * A Evolution API precisa do JID, não do UUID
   * 
   * @param conversationId - UUID da conversa
   * @returns whatsapp_id (JID) ou null se não encontrado
   */
  private static async getWhatsappIdFromConversationId(conversationId: string): Promise<string | null> {
    // Se já é um JID (contém @), retornar diretamente
    if (conversationId.includes('@')) {
      return conversationId;
    }

    try {
      const { data: conversation, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('whatsapp_id')
        .eq('id', conversationId)
        .maybeSingle();

      if (error || !conversation?.whatsapp_id) {
        debug.liveConversation('⚠️ whatsapp_id não encontrado para conversationId', { conversationId, error });
        return null;
      }

      // Extrair apenas o JID do formato instance|jid
      const whatsappId = conversation.whatsapp_id;
      if (whatsappId.includes('|')) {
        const jid = whatsappId.split('|')[1];
        debug.liveConversation('✅ whatsapp_id extraído', { conversationId, whatsappId, jid });
        return jid;
      }

      return whatsappId;
    } catch (error) {
      debug.liveConversation('❌ Erro ao obter whatsapp_id', { conversationId, error });
      return null;
    }
  }

  /**
   * Inicializar IndexedDB com fallback para localStorage
   */
  private static async initDB(): Promise<IDBDatabase | unknown> {
    try {
      return await this.initIndexedDB();
    } catch (error) {
      debug.liveConversation('⚠️ IndexedDB falhou, usando localStorage fallback', error);
      return this.initLocalStorageFallback();
    }
  }

  /**
   * Inicializar IndexedDB
   */
  private static async initIndexedDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // Store de mensagens
        if (!db.objectStoreNames.contains(this.STORES.MESSAGES)) {
          const messageStore = db.createObjectStore(this.STORES.MESSAGES, { keyPath: 'id' });
          messageStore.createIndex('conversation_id', 'conversation_id', { unique: false });
          messageStore.createIndex('timestamp', 'timestamp', { unique: false });
          messageStore.createIndex('wa_timestamp', 'wa_timestamp', { unique: false });
        }
        
        // Store de conversas
        if (!db.objectStoreNames.contains(this.STORES.CONVERSATIONS)) {
          const conversationStore = db.createObjectStore(this.STORES.CONVERSATIONS, { keyPath: 'id' });
          conversationStore.createIndex('last_message_at', 'last_message_at', { unique: false });
        }
        
        // Store de status de sincronização
        if (!db.objectStoreNames.contains(this.STORES.SYNC_STATUS)) {
          db.createObjectStore(this.STORES.SYNC_STATUS, { keyPath: 'conversation_id' });
        }
      };
    });
  }

  /**
   * Fallback para localStorage quando IndexedDB falha
   */
  private static initLocalStorageFallback(): unknown {
    debug.liveConversation('🔄 Inicializando fallback localStorage');
    
    return {
      transaction: (stores: string[]) => ({
        objectStore: (store: string) => ({
          put: (data: unknown) => {
            const key = `${this.DB_NAME}_${store}_${data.id}`;
            try {
              localStorage.setItem(key, JSON.stringify(data));
            } catch (error) {
              debug.liveConversation('❌ Erro ao salvar no localStorage', error);
            }
          },
          get: (id: string) => {
            const key = `${this.DB_NAME}_messages_${id}`;
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
          },
          getAll: (conversationId?: string) => {
            const keys = Object.keys(localStorage);
            const storeKeys = keys.filter(key => key.startsWith(`${this.DB_NAME}_messages_`));
            const messages: unknown[] = [];
            
            for (const key of storeKeys) {
              try {
                const data = localStorage.getItem(key);
                if (data) {
                  const message = JSON.parse(data);
                  if (!conversationId || message.conversation_id === conversationId) {
                    messages.push(message);
                  }
                }
              } catch (error) {
                debug.liveConversation('❌ Erro ao ler do localStorage', error);
              }
            }
            
            return messages;
          },
          clear: () => {
            const keys = Object.keys(localStorage);
            const storeKeys = keys.filter(key => key.startsWith(`${this.DB_NAME}_`));
            storeKeys.forEach(key => localStorage.removeItem(key));
          }
        })
      })
    };
  }

  /**
   * Carregar mensagens híbridas completas (Evolution API + Supabase + IndexedDB)
   * Retorna { messages, hasMore }
   */
  static async loadHybridMessages(
    conversationId: string,
    instanceName: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<{ messages: WhatsAppMessage[]; hasMore: boolean }> {
    try {
      debug.liveConversation('🔄 Carregando mensagens híbridas completas', {
        conversationId,
        instanceName,
        limit,
        offset
      });

      // 🔧 Resolver conversation_id (UUID) a partir do identificador fornecido
      const resolvedConversationId = await this.resolveConversationId(conversationId);
      if (!resolvedConversationId) {
        debug.liveConversation('❌ Não foi possível resolver conversationId', { conversationId });
        return { messages: [], hasMore: false };
      }

      debug.liveConversation('✅ conversationId resolvido', {
        original: conversationId,
        resolved: resolvedConversationId
      });

      // 1. Sempre buscar do Supabase primeiro (fonte mais confiável)
      let supabaseMessages: WhatsAppMessage[] = [];
      let hasMoreFromSupabase = false;
      
      try {
        debug.liveConversation('📡 Buscando mensagens do Supabase', { offset, limit });
        
        // Buscar limit + 1 para verificar se há mais mensagens
        const { data: messages, error } = await supabase
          .from('mod_comercial_atendimento_chat_conversations_messages')
          .select('*')
          .eq('conversation_id', resolvedConversationId)
          .order('wa_timestamp', { ascending: false, nullsFirst: false })
          .range(offset, offset + limit); // range é inclusivo, então retorna limit + 1 itens
        
        if (!error && messages) {
          // Verificar se há mais mensagens (se retornou mais que o limite)
          hasMoreFromSupabase = messages.length > limit;
          // Pegar apenas as primeiras 'limit' mensagens
          supabaseMessages = messages.slice(0, limit).map((msg: unknown) => ({
            ...msg,
            wa_timestamp: msg.wa_timestamp,
            wa_message_id: msg.wa_message_id,
            sender_type: msg.sender_type as 'client' | 'agent',
            media_key: null,
            decrypted_url: null,
            is_decrypted: false,
            mimetype: null,
            width: null,
            height: null,
            duration: null,
            media_size: null,
            _source: 'supabase' as const
          })) as WhatsAppMessage[];
          
          debug.liveConversation('✅ Supabase bem-sucedido', { 
            count: supabaseMessages.length,
            hasMore: hasMoreFromSupabase
          });
        }
      } catch (supabaseError) {
        debug.liveConversation('⚠️ Supabase falhou', supabaseError);
      }
      
      // 2. Se Supabase não retornou nada, tentar IndexedDB
      let localMessages: WhatsAppMessage[] = [];
      if (supabaseMessages.length === 0) {
        localMessages = await this.getMessagesFromIndexedDB(resolvedConversationId, limit, offset);
        debug.liveConversation('📦 IndexedDB', { count: localMessages.length });
      }

      // 3. Se nenhuma das fontes retornou, tentar Evolution API
      let evolutionMessages: WhatsAppMessage[] = [];
      if (supabaseMessages.length === 0 && localMessages.length === 0) {
        try {
          debug.liveConversation('📡 Buscando da Evolution API como fallback');
          // Evolution API precisa do JID, não do UUID
          const whatsappId = await this.getWhatsappIdFromConversationId(resolvedConversationId);
          if (whatsappId) {
            const evolutionMsgs = await this.getMessagesFromEvolutionAPI(whatsappId, instanceName, limit, offset);
            // Converter conversation_id para UUID antes de retornar
            evolutionMessages = evolutionMsgs.map(msg => ({
              ...msg,
              conversation_id: resolvedConversationId
            }));
          } else {
            debug.liveConversation('⚠️ Não foi possível obter whatsapp_id para Evolution API', { resolvedConversationId });
          }
          debug.liveConversation('✅ Evolution API bem-sucedida', { count: evolutionMessages.length });
        } catch (evolutionError) {
          debug.liveConversation('⚠️ Evolution API falhou', evolutionError);
        }
      }
      
      // 4. Mesclar todas as fontes (prioridade: Supabase > Evolution > Local)
      const mergedMessages = await this.mergeAllSources(localMessages, supabaseMessages, evolutionMessages);
      
      // 5. Aplicar limite após mesclagem para garantir que retornamos apenas 'limit' mensagens
      const limitedMessages = mergedMessages.slice(0, limit);
      
      // 6. Salvar no IndexedDB para cache futuro (se veio do Supabase ou Evolution)
      if (supabaseMessages.length > 0 || evolutionMessages.length > 0) {
        await this.saveMessagesToIndexedDB(limitedMessages);
      }
      
      // 7. Salvar no Supabase para persistência (se veio da Evolution API)
      if (evolutionMessages.length > 0) {
        try {
          await this.saveMessagesToSupabase(evolutionMessages);
          debug.liveConversation('✅ Mensagens da Evolution API salvas no Supabase', { count: evolutionMessages.length });
        } catch (saveError) {
          debug.liveConversation('⚠️ Falha ao salvar no Supabase', saveError);
        }
      }
      
      // 8. Determinar se há mais mensagens para carregar
      // Se mesclamos mais mensagens do que o limite, significa que há mais disponíveis
      const hasMore = hasMoreFromSupabase || mergedMessages.length > limit;
      
      debug.liveConversation('✅ Mensagens híbridas completas carregadas', {
        total: limitedMessages.length,
        mergedTotal: mergedMessages.length,
        fromLocal: localMessages.length,
        fromSupabase: supabaseMessages.length,
        fromEvolution: evolutionMessages.length,
        offset,
        hasMore,
        conversationId: resolvedConversationId
      });
      
      return { messages: limitedMessages, hasMore };
      
    } catch (error) {
      debug.liveConversation('❌ Erro ao carregar mensagens híbridas', error);
      throw error;
    }
  }

  /**
   * 🆕 Carregar mensagens anteriores usando cursor-based pagination
   */
  static async loadOlderMessages(
    conversationId: string,
    instanceName: string,
    beforeTimestamp: string,
    limit: number = 50
  ): Promise<WhatsAppMessage[]> {
    try {
      debug.liveConversation('🔄 Carregando mensagens anteriores', {
        conversationId,
        instanceName,
        beforeTimestamp,
        limit
      });

      // 🔧 Resolver conversation_id (UUID) a partir do identificador fornecido
      const resolvedConversationId = await this.resolveConversationId(conversationId);
      if (!resolvedConversationId) {
        debug.liveConversation('❌ Não foi possível resolver conversationId', { conversationId });
        return [];
      }

      debug.liveConversation('✅ conversationId resolvido para mensagens anteriores', {
        original: conversationId,
        resolved: resolvedConversationId
      });

      // 1. Buscar mensagens anteriores do IndexedDB primeiro
      const localOlderMessages = await this.getOlderMessagesFromIndexedDB(resolvedConversationId, beforeTimestamp, limit);
      
      // 2. Se não tem mensagens locais suficientes, buscar de múltiplas fontes
      if (localOlderMessages.length < limit) {
        debug.liveConversation('📡 Buscando mensagens anteriores de múltiplas fontes', {
          localCount: localOlderMessages.length,
          needed: limit
        });
        
        // 2a. Tentar Supabase primeiro (mais confiável)
        let supabaseOlderMessages: WhatsAppMessage[] = [];
        try {
          supabaseOlderMessages = await this.getOlderMessagesFromSupabase(resolvedConversationId, beforeTimestamp, limit);
          debug.liveConversation('✅ Supabase (anteriores) bem-sucedido', { count: supabaseOlderMessages.length });
        } catch (supabaseError) {
          debug.liveConversation('⚠️ Supabase (anteriores) falhou, tentando Evolution API', supabaseError);
        }
        
        // 2b. Se Supabase falhou ou retornou poucas mensagens, tentar Evolution API
        let evolutionOlderMessages: WhatsAppMessage[] = [];
        if (supabaseOlderMessages.length < limit) {
          try {
            // Evolution API precisa do JID, não do UUID
            const whatsappId = await this.getWhatsappIdFromConversationId(resolvedConversationId);
            if (whatsappId) {
              const evolutionMsgs = await this.getOlderMessagesFromEvolutionAPI(whatsappId, instanceName, beforeTimestamp, limit);
              // Converter conversation_id para UUID antes de retornar
              evolutionOlderMessages = evolutionMsgs.map(msg => ({
                ...msg,
                conversation_id: resolvedConversationId
              }));
            } else {
              debug.liveConversation('⚠️ Não foi possível obter whatsapp_id para Evolution API (anteriores)', { resolvedConversationId });
            }
            debug.liveConversation('✅ Evolution API (anteriores) bem-sucedida', { count: evolutionOlderMessages.length });
          } catch (evolutionError) {
            debug.liveConversation('⚠️ Evolution API (anteriores) falhou', evolutionError);
          }
        }
        
        // 3. Mesclar todas as fontes de mensagens anteriores
        const mergedOlderMessages = await this.mergeAllSources(localOlderMessages, supabaseOlderMessages, evolutionOlderMessages);
        
        // 4. Salvar mensagens anteriores da Evolution API no Supabase (se houver)
        if (evolutionOlderMessages.length > 0) {
          try {
            await this.saveMessagesToSupabase(evolutionOlderMessages);
            debug.liveConversation('✅ Mensagens anteriores da Evolution API salvas no Supabase', { count: evolutionOlderMessages.length });
          } catch (saveError) {
            debug.liveConversation('⚠️ Falha ao salvar mensagens anteriores no Supabase', saveError);
          }
        }
        
        // 5. Salvar todas as mensagens anteriores mescladas no IndexedDB
        await this.saveMessagesToIndexedDB(mergedOlderMessages);
        
        return mergedOlderMessages.slice(0, limit);
      }
      
      // Se tem mensagens locais suficientes, retornar diretamente
      debug.liveConversation('✅ Usando mensagens anteriores locais', { 
        count: localOlderMessages.length,
        conversationId: resolvedConversationId
      });
      return localOlderMessages;
      
    } catch (error) {
      debug.liveConversation('❌ Erro ao carregar mensagens anteriores', error);
      throw error;
    }
  }

  /**
   * Buscar mensagens do IndexedDB
   */
  private static async getMessagesFromIndexedDB(
    conversationId: string,
    limit: number,
    offset: number
  ): Promise<WhatsAppMessage[]> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([this.STORES.MESSAGES], 'readonly');
      const store = transaction.objectStore(this.STORES.MESSAGES);
      const index = store.index('conversation_id');
      
      return new Promise((resolve, reject) => {
        const request = index.getAll(conversationId);
        request.onsuccess = () => {
          const messages = request.result as WhatsAppMessage[];
          // Ordenar por timestamp e aplicar paginação
          const sortedMessages = messages
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(offset, offset + limit);
          resolve(sortedMessages);
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      debug.liveConversation('❌ Erro ao buscar do IndexedDB', error);
      return [];
    }
  }

  /**
   * 🆕 Buscar mensagens anteriores do IndexedDB usando cursor-based pagination
   */
  private static async getOlderMessagesFromIndexedDB(
    conversationId: string,
    beforeTimestamp: string,
    limit: number
  ): Promise<WhatsAppMessage[]> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([this.STORES.MESSAGES], 'readonly');
      const store = transaction.objectStore(this.STORES.MESSAGES);
      const index = store.index('conversation_id');
      
      return new Promise((resolve, reject) => {
        const request = index.getAll(conversationId);
        request.onsuccess = () => {
          const messages = request.result as WhatsAppMessage[];
          const beforeTime = new Date(beforeTimestamp).getTime();
          
          // Filtrar mensagens anteriores ao timestamp e ordenar por timestamp (mais antigas primeiro)
          const olderMessages = messages
            .filter(msg => new Date(msg.timestamp).getTime() < beforeTime)
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
            .slice(-limit); // Pegar as últimas (mais antigas) limit mensagens
          
          resolve(olderMessages);
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      debug.liveConversation('❌ Erro ao buscar mensagens anteriores do IndexedDB', error);
      return [];
    }
  }

  /**
   * Buscar mensagens do Supabase com paginação
   */
  private static async getMessagesFromSupabase(
    conversationId: string,
    limit: number,
    offset: number
  ): Promise<WhatsAppMessage[]> {
    try {
      // Buscar com paginação + 1 para saber se há mais mensagens
      const { data: messages, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('wa_timestamp', { ascending: false, nullsFirst: false })
        .range(offset, offset + limit); // +1 para verificar se há mais

      if (error) {
        debug.liveConversation('❌ Erro ao buscar do Supabase', error);
        throw error;
      }

      debug.liveConversation('📊 Mensagens do Supabase', { 
        total: messages?.length || 0, 
        offset, 
        limit,
        hasMore: (messages?.length || 0) > limit
      });

      // Retornar apenas o limite solicitado (não o +1)
      const resultMessages = (messages || []).slice(0, limit);

      return resultMessages.map((msg: unknown) => ({
        ...msg,
        wa_timestamp: msg.wa_timestamp,
        wa_message_id: msg.wa_message_id,
        sender_type: msg.sender_type as 'client' | 'agent',
        media_key: null,
        decrypted_url: null,
        is_decrypted: false,
        mimetype: null,
        width: null,
        height: null,
        duration: null,
        media_size: null,
        _source: 'supabase' as const
      })) as WhatsAppMessage[];
    } catch (error) {
      debug.liveConversation('❌ Erro ao buscar do Supabase', error);
      return [];
    }
  }

  /**
   * 🆕 Buscar mensagens anteriores do Supabase usando cursor-based pagination
   */
  private static async getOlderMessagesFromSupabase(
    conversationId: string,
    beforeTimestamp: string,
    limit: number
  ): Promise<WhatsAppMessage[]> {
    try {
      const { data: messages, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .lt('timestamp', beforeTimestamp)
        .order('wa_timestamp', { ascending: false, nullsFirst: false })
        .limit(limit);

      if (error) {
        debug.liveConversation('❌ Erro ao buscar mensagens anteriores do Supabase', error);
        throw error;
      }

      // Reverter ordem para ter as mais antigas primeiro
      return (messages || []).reverse().map(msg => ({
        ...msg,
        sender_type: msg.sender_type as 'client' | 'agent',
        media_key: null,
        decrypted_url: null,
        is_decrypted: false,
        mimetype: null,
        width: null,
        height: null,
        duration: null,
        media_size: null,
        _source: 'supabase' as const
      })) as WhatsAppMessage[];
    } catch (error) {
      debug.liveConversation('❌ Erro ao buscar mensagens anteriores do Supabase', error);
      return [];
    }
  }

  /**
   * Buscar mensagens da Evolution API
   */
  private static async getMessagesFromEvolutionAPI(
    conversationId: string,
    instanceName: string,
    limit: number,
    offset: number
  ): Promise<WhatsAppMessage[]> {
    try {
      // Buscar configuração da instância com cache e Circuit Breaker
      const instanceData = await this.getInstanceConfig(instanceName);
      const { api_url, api_key } = instanceData;
      
      // Chamar Evolution API para buscar mensagens com timeout e retry
      const evolutionUrl = `${api_url}/chat/findMessages/${instanceName}`;
      
      const response = await NetworkUtils.fetchWithRetry(evolutionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': api_key
        },
        body: JSON.stringify({
          where: {
            key: {
              remoteJid: conversationId
            }
          },
          limit: limit,
          offset: offset
        })
      }, 3, 15000); // 3 tentativas, 15s timeout

      if (!response.ok) {
        const errorText = await response.text();
        debug.liveConversation('❌ Erro na Evolution API', {
          status: response.status,
          errorText
        });
        throw new Error(`Evolution API falhou: ${response.status}`);
      }

      const evolutionData: EvolutionApiResponse = await response.json();
      
      // Converter mensagens da Evolution API para formato WhatsAppMessage
      // Nota: conversationId aqui é o JID usado para buscar na Evolution API
      // Mas precisamos do UUID para salvar no banco. Isso será tratado pelo método que chama esta função.
      const whatsappMessages = evolutionData.data.map(evolutionMsg => 
        this.convertEvolutionMessageToWhatsApp(evolutionMsg, conversationId)
      );

      debug.liveConversation('✅ Mensagens carregadas da Evolution API', {
        count: whatsappMessages.length,
        total: evolutionData.total
      });

      return whatsappMessages;
    } catch (error) {
      debug.liveConversation('❌ Erro ao buscar da Evolution API', error);
      return [];
    }
  }

  /**
   * 🆕 Buscar mensagens anteriores da Evolution API usando cursor-based pagination
   */
  private static async getOlderMessagesFromEvolutionAPI(
    conversationId: string,
    instanceName: string,
    beforeTimestamp: string,
    limit: number
  ): Promise<WhatsAppMessage[]> {
    try {
      // Buscar configuração da instância com cache e Circuit Breaker
      const instanceData = await this.getInstanceConfig(instanceName);
      const { api_url, api_key } = instanceData;
      
      // Chamar Evolution API para buscar mensagens anteriores com timeout e retry
      const evolutionUrl = `${api_url}/chat/findMessages/${instanceName}`;
      
      const response = await NetworkUtils.fetchWithRetry(evolutionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': api_key
        },
        body: JSON.stringify({
          where: {
            key: {
              remoteJid: conversationId
            },
            messageTimestamp: {
              $lt: new Date(beforeTimestamp).getTime() / 1000 // Converter para segundos
            }
          },
          limit: limit,
          sort: {
            messageTimestamp: -1 // Mais recentes primeiro
          }
        })
      }, 3, 15000); // 3 tentativas, 15s timeout

      if (!response.ok) {
        const errorText = await response.text();
        debug.liveConversation('❌ Erro na Evolution API (anteriores)', {
          status: response.status,
          errorText
        });
        throw new Error(`Evolution API (anteriores) falhou: ${response.status}`);
      }

      const evolutionData: EvolutionApiResponse = await response.json();
      
      // Converter mensagens da Evolution API para formato WhatsAppMessage
      const whatsappMessages = evolutionData.data.map(evolutionMsg => 
        this.convertEvolutionMessageToWhatsApp(evolutionMsg, conversationId)
      );

      // Reverter ordem para ter as mais antigas primeiro
      const olderMessages = whatsappMessages.reverse();

      debug.liveConversation('✅ Mensagens anteriores carregadas da Evolution API', {
        count: olderMessages.length,
        total: evolutionData.total
      });

      return olderMessages;
    } catch (error) {
      debug.liveConversation('❌ Erro ao buscar mensagens anteriores da Evolution API', error);
      return [];
    }
  }

  /**
   * Converter mensagem da Evolution API para WhatsAppMessage
   */
  private static convertEvolutionMessageToWhatsApp(
    evolutionMsg: EvolutionMessage,
    conversationId: string
  ): WhatsAppMessage {
    const messageContent = this.extractMessageContent(evolutionMsg.message);
    const mediaData = this.extractMediaData(evolutionMsg.message);
    
    return {
      id: evolutionMsg.key.id,
      conversation_id: conversationId,
      message: messageContent,
      sender_type: evolutionMsg.key.fromMe ? 'agent' : 'client',
      sender_name: evolutionMsg.pushName || (evolutionMsg.key.fromMe ? 'Agente' : 'Cliente'),
      timestamp: new Date(evolutionMsg.messageTimestamp * 1000).toISOString(),
      wa_timestamp: evolutionMsg.messageTimestamp,
      wa_message_id: evolutionMsg.key.id,
      
      // Campos de mídia
      media_url: mediaData.url,
      media_type: mediaData.type,
      media_filename: mediaData.filename,
      media_size: mediaData.size,
      has_media: !!mediaData.url,
      media_key: mediaData.mediaKey,
      decrypted_url: null, // Será preenchido pela descriptografia
      is_decrypted: false,
      mimetype: mediaData.mimetype,
      width: mediaData.width,
      height: mediaData.height,
      duration: mediaData.duration,
      
      // Campos de controle
      message_type: evolutionMsg.messageType,
      attachments: mediaData.url ? {
        url: mediaData.url,
        type: mediaData.type,
        filename: mediaData.filename,
        mimetype: mediaData.mimetype,
        mediaKey: mediaData.mediaKey,
        fileLength: mediaData.size,
        width: mediaData.width,
        height: mediaData.height,
        duration: mediaData.duration
      } : null,
      from_agent: evolutionMsg.key.fromMe,
      sent_via: 'whatsapp',
      is_read: false,
      is_delivered: true,
      message_status: 'received',
      
      // Campos extras
      contact_info: null,
      location: null,
      mentions: null,
      reactions: null,
      reply_context: null,
      crypto_metadata: mediaData.mediaKey ? {
        mediaKey: mediaData.mediaKey,
        mimetype: mediaData.mimetype,
        filename: mediaData.filename,
        fileLength: mediaData.size
      } : null,
      
      // Campos de sincronização
      _last_sync: new Date().toISOString(),
      _source: 'hybrid' as const,
    };
  }

  /**
   * Extrair conteúdo da mensagem
   */
  private static extractMessageContent(message: unknown): string {
    if (message.textMessage) return message.textMessage.text || '';
    if (message.imageMessage) return '[Imagem]';
    if (message.videoMessage) return '[Vídeo]';
    if (message.audioMessage) return '[Áudio]';
    if (message.documentMessage) return '[Documento]';
    if (message.stickerMessage) return '[Sticker]';
    if (message.locationMessage) return '[Localização]';
    if (message.contactMessage) return '[Contato]';
    return '[Mensagem]';
  }

  /**
   * Extrair dados de mídia
   */
  private static extractMediaData(message: unknown): {
    url?: string;
    type?: string;
    filename?: string;
    size?: number;
    mediaKey?: string;
    mimetype?: string;
    width?: number;
    height?: number;
    duration?: number;
  } {
    const mediaTypes = ['imageMessage', 'videoMessage', 'audioMessage', 'documentMessage', 'stickerMessage'];
    
    for (const mediaType of mediaTypes) {
      if (message[mediaType]) {
        const media = message[mediaType];
        return {
          url: media.url || media.directPath,
          type: mediaType.replace('Message', ''),
          filename: media.fileName || media.filename,
          size: media.fileLength ? parseInt(media.fileLength) : undefined,
          mediaKey: media.mediaKey,
          mimetype: media.mimetype,
          width: media.width,
          height: media.height,
          duration: media.seconds
        };
      }
    }
    
    return {};
  }

  /**
   * Mesclar mensagens de todas as fontes (Híbrido Completo com Validação)
   */
  private static async mergeAllSources(
    localMessages: WhatsAppMessage[],
    evolutionMessages: WhatsAppMessage[],
    supabaseMessages: WhatsAppMessage[]
  ): Promise<WhatsAppMessage[]> {
    debug.liveConversation('🔄 Iniciando mesclagem com validação', {
      local: localMessages.length,
      evolution: evolutionMessages.length,
      supabase: supabaseMessages.length
    });

    // 1. Validar dados de todas as fontes
    const validatedLocal = MessageValidator.validateMessages(localMessages);
    const validatedEvolution = MessageValidator.validateMessages(evolutionMessages);
    const validatedSupabase = MessageValidator.validateMessages(supabaseMessages);

    debug.liveConversation('✅ Validação concluída', {
      localValid: validatedLocal.length,
      evolutionValid: validatedEvolution.length,
      supabaseValid: validatedSupabase.length
    });

    // 2. Detectar conflitos
    const conflicts = MessageValidator.detectConflicts(
      validatedLocal,
      validatedEvolution,
      validatedSupabase
    );

    if (conflicts.length > 0) {
      debug.liveConversation('⚠️ Conflitos detectados', {
        count: conflicts.length,
        conflicts: conflicts.map(c => ({ id: c.id, type: c.conflict }))
      });
    }

    // 3. Resolver conflitos
    const resolvedConflicts = MessageValidator.resolveConflicts(conflicts);

    // 4. Mesclar com prioridades
    const messageMap = new Map<string, WhatsAppMessage>();
    
    // Adicionar mensagens locais (menor prioridade)
    validatedLocal.forEach(msg => {
      messageMap.set(msg.id, { ...msg, _source: 'indexeddb' });
    });
    
    // Adicionar/atualizar com mensagens do Supabase (prioridade média)
    validatedSupabase.forEach(msg => {
      const existing = messageMap.get(msg.id);
      if (existing) {
        messageMap.set(msg.id, { 
          ...existing, 
          ...msg, 
          _source: existing._source === 'indexeddb' ? 'hybrid-supabase' : 'supabase',
          _last_sync: new Date().toISOString()
        });
      } else {
        messageMap.set(msg.id, { 
          ...msg, 
          _source: 'supabase',
          _last_sync: new Date().toISOString()
        });
      }
    });
    
    // Adicionar/atualizar com mensagens da Evolution API (maior prioridade)
    validatedEvolution.forEach(msg => {
      const existing = messageMap.get(msg.id);
      if (existing) {
        messageMap.set(msg.id, { 
          ...existing, 
          ...msg, 
          _source: 'hybrid' as const,
          _last_sync: new Date().toISOString()
        });
      } else {
        messageMap.set(msg.id, { 
          ...msg, 
          _source: 'hybrid' as const,
          _last_sync: new Date().toISOString()
        });
      }
    });

    // 5. Adicionar mensagens com conflitos resolvidos
    resolvedConflicts.forEach(msg => {
      messageMap.set(msg.id, msg);
    });
    
    // 6. Converter para array, sanitizar e ordenar
    const mergedMessages = Array.from(messageMap.values())
      .map(msg => MessageValidator.sanitizeMessage(msg))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    debug.liveConversation('✅ Mesclagem concluída', {
      total: mergedMessages.length,
      conflictsResolved: resolvedConflicts.length
    });
    
    return mergedMessages;
  }

  /**
   * Mesclar mensagens locais e da Evolution API (método legado)
   */
  private static async mergeAndSyncMessages(
    localMessages: WhatsAppMessage[],
    evolutionMessages: WhatsAppMessage[]
  ): Promise<WhatsAppMessage[]> {
    return this.mergeAllSources(localMessages, evolutionMessages, []);
  }

  /**
   * Salvar mensagens no IndexedDB
   */
  private static async saveMessagesToIndexedDB(messages: WhatsAppMessage[]): Promise<void> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([this.STORES.MESSAGES], 'readwrite');
      const store = transaction.objectStore(this.STORES.MESSAGES);
      
      for (const message of messages) {
        await new Promise<void>((resolve, reject) => {
          const request = store.put(message);
          request.onsuccess = () => resolve();
          request.onerror = () => reject(request.error);
        });
      }
      
      debug.liveConversation('✅ Mensagens salvas no IndexedDB', {
        count: messages.length
      });
    } catch (error) {
      debug.liveConversation('❌ Erro ao salvar no IndexedDB', error);
    }
  }

  /**
   * Salvar mensagens no Supabase (Híbrido Completo)
   */
  private static async saveMessagesToSupabase(messages: WhatsAppMessage[]): Promise<void> {
    try {
      // Converter WhatsAppMessage para formato do Supabase
      const supabaseMessages = messages.map(msg => ({
        id: msg.id,
        conversation_id: msg.conversation_id,
        message: msg.message,
        sender_type: msg.sender_type,
        sender_name: msg.sender_name,
        timestamp: msg.timestamp,
        wa_timestamp: msg.wa_timestamp,
        wa_message_id: msg.wa_message_id,
        media_url: msg.media_url,
        media_type: msg.media_type,
        media_filename: msg.media_filename,
        media_size: msg.media_size,
        has_media: msg.has_media,
        media_key: msg.media_key,
        decrypted_url: msg.decrypted_url,
        is_decrypted: msg.is_decrypted,
        mimetype: msg.mimetype,
        width: msg.width,
        height: msg.height,
        duration: msg.duration,
        message_type: msg.message_type,
        attachments: msg.attachments,
        from_agent: msg.from_agent,
        sent_via: msg.sent_via,
        is_read: msg.is_read,
        is_delivered: msg.is_delivered,
        message_status: msg.message_status,
        contact_info: msg.contact_info,
        location: msg.location,
        mentions: msg.mentions,
        reactions: msg.reactions,
        reply_context: msg.reply_context,
        crypto_metadata: msg.crypto_metadata,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));

      // Usar upsert para evitar duplicatas
      const { error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .upsert(supabaseMessages, { 
          onConflict: 'id',
          ignoreDuplicates: false 
        });

      if (error) {
        debug.liveConversation('❌ Erro ao salvar no Supabase', error);
        throw error;
      }

      debug.liveConversation('✅ Mensagens salvas no Supabase', {
        count: messages.length
      });
    } catch (error) {
      debug.liveConversation('❌ Erro ao salvar no Supabase', error);
    }
  }

  /**
   * Adicionar nova mensagem (Híbrido Completo)
   */
  static async addMessage(message: WhatsAppMessage): Promise<void> {
    try {
      // 1. Salvar no IndexedDB para cache imediato
      await this.saveMessagesToIndexedDB([message]);
      
      // 2. Salvar no Supabase para persistência
      await this.saveMessagesToSupabase([message]);
      
      debug.liveConversation('✅ Mensagem adicionada híbridamente completa', {
        messageId: message.id,
        conversationId: message.conversation_id,
        sources: ['indexeddb', 'supabase']
      });
    } catch (error) {
      debug.liveConversation('❌ Erro ao adicionar mensagem', error);
      throw error;
    }
  }

  /**
   * Sincronizar mensagens (Híbrido Completo - Evolution API + Supabase)
   */
  static async syncMessages(conversationId: string, instanceName: string): Promise<WhatsAppMessage[]> {
    try {
      debug.liveConversation('🔄 Sincronizando mensagens híbridas completas', { conversationId, instanceName });
      
      // 1. Tentar Evolution API primeiro (dados mais frescos)
      let evolutionMessages: WhatsAppMessage[] = [];
      try {
        evolutionMessages = await this.getMessagesFromEvolutionAPI(conversationId, instanceName, 20, 0);
        debug.liveConversation('✅ Evolution API sincronizada', { count: evolutionMessages.length });
      } catch (evolutionError) {
        debug.liveConversation('⚠️ Evolution API falhou na sincronização', evolutionError);
      }
      
      // 2. Se Evolution API falhou, tentar Supabase
      let supabaseMessages: WhatsAppMessage[] = [];
      if (evolutionMessages.length === 0) {
        try {
          supabaseMessages = await this.getMessagesFromSupabase(conversationId, 20, 0);
          debug.liveConversation('✅ Supabase sincronizado', { count: supabaseMessages.length });
        } catch (supabaseError) {
          debug.liveConversation('⚠️ Supabase falhou na sincronização', supabaseError);
        }
      }

      // 3. Mesclar todas as fontes
      const allMessages = await this.mergeAllSources([], evolutionMessages, supabaseMessages);

      // 4. Atualizar cache local
      if (allMessages.length > 0) {
        await this.saveMessagesToIndexedDB(allMessages);
      }

      // 5. Salvar Evolution API no Supabase para persistência
      if (evolutionMessages.length > 0) {
        await this.saveMessagesToSupabase(evolutionMessages);
      }

      debug.liveConversation('✅ Sincronização híbrida completa concluída', {
        evolutionCount: evolutionMessages.length,
        supabaseCount: supabaseMessages.length,
        totalSynced: allMessages.length
      });

      return allMessages;
    } catch (error) {
      debug.liveConversation('❌ Erro na sincronização híbrida', error);
      throw error;
    }
  }

  /**
   * Limpar cache local
   */
  static async clearLocalCache(conversationId?: string): Promise<void> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([this.STORES.MESSAGES], 'readwrite');
      const store = transaction.objectStore(this.STORES.MESSAGES);
      
      if (conversationId) {
        // Limpar mensagens de uma conversa específica
        const index = store.index('conversation_id');
        const request = index.getAllKeys(conversationId);
        request.onsuccess = () => {
          const keys = request.result;
          keys.forEach(key => store.delete(key));
        };
      } else {
        // Limpar todo o cache
        store.clear();
      }
      
      debug.liveConversation('✅ Cache local limpo', { conversationId });
    } catch (error) {
      debug.liveConversation('❌ Erro ao limpar cache', error);
    }
  }

  /**
   * Verificar status de sincronização
   */
  static async getSyncStatus(conversationId: string): Promise<{
    lastSync: string | null;
    localCount: number;
    needsSync: boolean;
  }> {
    try {
      const db = await this.initDB();
      const transaction = db.transaction([this.STORES.SYNC_STATUS, this.STORES.MESSAGES], 'readonly');
      
      // Buscar status de sincronização
      const syncStore = transaction.objectStore(this.STORES.SYNC_STATUS);
      const syncRequest = syncStore.get(conversationId);
      
      // Contar mensagens locais
      const messageStore = transaction.objectStore(this.STORES.MESSAGES);
      const messageIndex = messageStore.index('conversation_id');
      const messageRequest = messageIndex.count(conversationId);
      
      return new Promise((resolve, reject) => {
        let syncResult: unknown = null;
        let localCount = 0;
        let completed = 0;
        
        const checkComplete = () => {
          completed++;
          if (completed === 2) {
            const lastSync = syncResult?.last_sync || null;
            const needsSync = !lastSync || (Date.now() - new Date(lastSync).getTime()) > 300000; // 5 minutos
            
            resolve({
              lastSync,
              localCount,
              needsSync
            });
          }
        };
        
        syncRequest.onsuccess = () => {
          syncResult = syncRequest.result;
          checkComplete();
        };
        
        messageRequest.onsuccess = () => {
          localCount = messageRequest.result;
          checkComplete();
        };
        
        syncRequest.onerror = () => reject(syncRequest.error);
        messageRequest.onerror = () => reject(messageRequest.error);
      });
    } catch (error) {
      debug.liveConversation('❌ Erro ao verificar status de sincronização', error);
      return {
        lastSync: null,
        localCount: 0,
        needsSync: true
      };
    }
  }
}
