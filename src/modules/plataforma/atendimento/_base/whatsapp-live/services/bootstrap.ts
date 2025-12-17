import type { LiveMsg } from "../types/LiveMsg";
import { supabase } from "@/integrations/supabase/client";

// Função auxiliar para mapear mensagens do banco para o formato LiveMsg
function mapDbMessageToLiveMsg(msg: unknown): LiveMsg {
  return {
    instance: msg.instance_id, // Ajuste conforme necessário
    msgId: msg.whatsapp_message_id || msg.id,
    remoteJid: msg.conversation_id, // Ou buscar o remote_jid da conversa
    direction: msg.is_from_me ? "out" : "in",
    messageType: (msg.message_type || 'text') as LiveMsg['messageType'],
    text: msg.content,
    mediaUrl: msg.media_url,
    waTs: msg.ts_message || msg.created_at,
    raw: msg // Manter dados brutos para debug
  };
}

export async function findChats(instance: string, body: unknown = {}) {
  console.log('🔍 [findChats] Iniciando busca de chats no banco:', { instance, body });
  
  try {
    // Busca na tabela de conversas
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('*')
      .order('last_message_at', { ascending: false });

    if (error) {
      console.error('❌ [findChats] Erro ao buscar chats:', error);
      throw error;
    }

    console.log('✅ [findChats] Chats encontrados:', data?.length || 0);
    return data || [];
  } catch (error) {
    console.error('❌ [findChats] Exceção:', error);
    return [];
  }
}

export async function findContacts(instance: string, body: unknown = {}) {
  console.log('🔍 [findContacts] Iniciando busca de contatos no banco:', { instance, body });
  
  try {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .select('*');

    if (error) {
      console.error('❌ [findContacts] Erro ao buscar contatos:', error);
      throw error;
    }

    console.log('✅ [findContacts] Contatos encontrados:', data?.length || 0);
    return data || [];
  } catch (error) {
    console.error('❌ [findContacts] Exceção:', error);
    return [];
  }
}

export async function extractContacts(instance: string, maxPages?: number, maxMessagesPerPage?: number) {
  return findContacts(instance);
}

export async function findLastMessage(instance: string, remoteJid: string, limit?: number) {
  console.log(`🔍 [findLastMessage] Buscando última mensagem no banco para ${remoteJid}`);
  
  try {
    // Tentar encontrar conversa por whatsapp_id ou ID
    let conversationId = remoteJid;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(remoteJid);

    if (!isUuid) {
        const { data: conversation } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('id')
        .eq('whatsapp_id', remoteJid)
        .maybeSingle();
        
        if (conversation) {
            conversationId = conversation.id;
        } else {
             console.warn(`⚠️ [findLastMessage] Conversa não encontrada por whatsapp_id: ${remoteJid}`);
             return { success: false, error: "Conversa não encontrada" };
        }
    }

    // Buscar a última mensagem dessa conversa
    const { data: message, error: msgError } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (msgError || !message) {
      return { success: false, error: "Nenhuma mensagem encontrada" };
    }

    return {
      success: true,
      data: {
        lastMessage: message,
        remoteJid: remoteJid,
        timestamp: new Date(message.created_at).getTime() / 1000,
        messageType: message.message_type
      },
      stats: {
        messagesFound: 1,
        lastMessageDate: message.created_at,
        remoteJid: remoteJid
      }
    };

  } catch (error) {
    console.error("❌ [findLastMessage] Erro:", error);
    throw new Error(`findLastMessage: ${(error as Error).message}`);
  }
}

/**
 * ✅ FUNÇÃO CORRETA: Buscar mensagens usando ID da tabela e FK
 * 
 * Esta função usa o relacionamento correto do banco de dados:
 * - conversationId: ID da tabela mod_comercial_atendimento_chat_conversations (PK: id)
 * - Busca mensagens usando conversation_id (FK) na tabela mod_comercial_atendimento_chat_conversations_messages
 * 
 * Esta é a forma CORRETA de trabalhar com relacionamentos: usar ID da tabela (PK) e FK da tabela relacionada
 * 
 * @param conversationId - ID da tabela mod_comercial_atendimento_chat_conversations.id (UUID)
 * @param opts - Opções de paginação
 * @returns Array de mensagens no formato esperado pelo mapToLiveMsgs
 */
export async function findMessagesByConversationId(
  conversationId: string,
  opts?: { limit?: number; cursor?: string | null; page?: number }
) {
  console.log(`🔍 [findMessagesByConversationId] Usando ID da tabela e FK para buscar mensagens:`, {
    conversationId,
    relacionamento: 'mod_comercial_atendimento_chat_conversations.id -> mod_comercial_atendimento_chat_conversations_messages.conversation_id'
  });
  
  try {
    const limit = opts?.limit ?? 200;
    
    // 1. Buscar o JID da conversa para usar no mapeamento
    const { data: conversation } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('whatsapp_id')
      .eq('id', conversationId)
      .maybeSingle();
    
    let actualJid = '';
    if (conversation?.whatsapp_id) {
      // Limpar JID se vier com formato UUID|JID
      let cleanedJid = conversation.whatsapp_id;
      if (cleanedJid.includes('|')) {
        const parts = cleanedJid.split('|');
        cleanedJid = parts[parts.length - 1];
      }
      actualJid = cleanedJid;
      console.log(`✅ [findMessagesByConversationId] JID encontrado: ${actualJid}`);
    } else {
      console.warn(`⚠️ [findMessagesByConversationId] Conversa não encontrada ou sem whatsapp_id para conversation_id: ${conversationId}`);
    }
    
    // 2. Buscar mensagens usando FK conversation_id (referencia mod_comercial_atendimento_chat_conversations.id)
    // ✅ FORMA CORRETA: Usar FK conversation_id para buscar mensagens relacionadas
    console.log(`🔍 [findMessagesByConversationId] Executando query usando FK conversation_id:`, {
      conversationId,
      tabela: 'mod_comercial_atendimento_chat_conversations_messages',
      campoFK: 'conversation_id',
      referencia: 'mod_comercial_atendimento_chat_conversations.id'
    });
    const query = supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*')
      .eq('conversation_id', conversationId) // ✅ FK que referencia mod_comercial_atendimento_chat_conversations.id
      .order('created_at', { ascending: false })
      .limit(limit);

    const result = await query;
    
    if (result.error) {
      console.error('❌ [findMessagesByConversationId] Erro ao buscar mensagens:', {
        error: result.error,
        conversationId,
        errorMessage: result.error.message,
        errorDetails: result.error.details,
        errorHint: result.error.hint
      });
      throw result.error;
    }
    
    const dbMessages = result.data || [];
    console.log(`✅ [findMessagesByConversationId] ${dbMessages.length} mensagens encontradas usando relacionamento correto (ID da tabela -> FK):`, {
      conversationId,
      mensagensEncontradas: dbMessages.length,
      metodo: 'FK conversation_id referenciando mod_comercial_atendimento_chat_conversations.id',
      sampleMessages: dbMessages.slice(0, 3).map(m => ({
        id: m.id,
        conversation_id: m.conversation_id,
        content_preview: m.content?.substring(0, 50),
        hasContent: !!m.content,
        message_type: m.message_type,
        created_at: m.created_at
      }))
    });
    
    // 🔍 DEBUG: Se não há mensagens, verificar se a conversa existe (usando ID da tabela)
    if (dbMessages.length === 0) {
      console.warn('⚠️ [findMessagesByConversationId] NENHUMA mensagem encontrada! Verificando se conversa existe usando ID da tabela...', {
        conversationId,
        metodo: 'Busca por mod_comercial_atendimento_chat_conversations.id (PK)'
      });
      const { data: convCheck, error: convError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('id, whatsapp_id, wa_remote_jid')
        .eq('id', conversationId) // ✅ Busca usando ID da tabela (PK)
        .maybeSingle();
      
      if (convError) {
        console.error('❌ [findMessagesByConversationId] Erro ao verificar conversa:', convError);
      } else if (convCheck) {
        console.log('✅ [findMessagesByConversationId] Conversa existe:', {
          id: convCheck.id,
          whatsapp_id: convCheck.whatsapp_id,
          wa_remote_jid: convCheck.wa_remote_jid
        });
        
        // Verificar se há mensagens usando outro campo (caso conversation_id não esteja populado)
        const { data: altMessages, error: altError } = await supabase
          .from('mod_comercial_atendimento_chat_conversations_messages')
          .select('id, conversation_id, content, created_at')
          .limit(5);
        
        if (!altError && altMessages && altMessages.length > 0) {
          console.log('📋 [findMessagesByConversationId] Amostra de mensagens na tabela:', altMessages.map(m => ({
            id: m.id,
            conversation_id: m.conversation_id,
            hasContent: !!m.content,
            created_at: m.created_at
          })));
        }
      } else {
        console.warn('⚠️ [findMessagesByConversationId] Conversa NÃO existe no banco para conversation_id:', conversationId);
      }
    }
    
    // 3. Transformar para o formato esperado pelo mapToLiveMsgs (compatível com Evolution API)
    const messages = dbMessages.map((msg, index) => {
      const content = msg.content || '';
      
      // 🔍 DEBUG: Log da primeira mensagem para verificar estrutura
      if (index === 0) {
        console.log('🔍 [findMessagesByConversationId] Primeira mensagem (DB):', {
          id: msg.id,
          content: content?.substring(0, 50),
          contentLength: content?.length || 0,
          message_type: msg.message_type,
          is_from_me: msg.is_from_me,
          created_at: msg.created_at,
          hasContent: !!content
        });
      }
      
      return {
        key: {
          id: msg.whatsapp_message_id || msg.id,
          fromMe: msg.is_from_me,
          remoteJid: actualJid
        },
        messageTimestamp: new Date(msg.ts_message || msg.created_at || Date.now()).getTime() / 1000,
        pushName: msg.sender_name,
        message: {
          // Forçar o conteúdo como conversation/text como fallback seguro
          conversation: content,
          extendedTextMessage: { text: content },
          
          // Mapeamentos específicos de tipo
          imageMessage: msg.message_type === 'image' ? { url: msg.media_url, caption: content } : undefined,
          videoMessage: msg.message_type === 'video' ? { url: msg.media_url, caption: content } : undefined,
          audioMessage: msg.message_type === 'audio' ? { url: msg.media_url } : undefined,
          documentMessage: msg.message_type === 'document' ? { url: msg.media_url, caption: content } : undefined,
        }
      };
    });
    
    // 🔍 DEBUG: Log da primeira mensagem transformada
    if (messages.length > 0) {
      console.log('🔍 [findMessagesByConversationId] Primeira mensagem transformada:', {
        hasKey: !!messages[0].key,
        hasMessage: !!messages[0].message,
        hasConversation: !!messages[0].message?.conversation,
        hasExtendedText: !!messages[0].message?.extendedTextMessage,
        conversationContent: messages[0].message?.conversation?.substring(0, 50),
        extendedTextContent: messages[0].message?.extendedTextMessage?.text?.substring(0, 50),
        totalTransformed: messages.length,
        willBeMappedToLiveMsg: true
      });
    } else {
      console.warn('⚠️ [findMessagesByConversationId] NENHUMA mensagem transformada para retornar!', {
        conversationId,
        dbMessagesCount: dbMessages.length,
        hasDbMessages: dbMessages.length > 0
      });
    }
    
    return messages;
  } catch (error) {
    console.error("❌ [findMessagesByConversationId] Erro geral:", error);
    throw error;
  }
}

export async function findMessages(instance: string, remoteJid: string, opts?: { limit?: number; cursor?: string | null; page?: number }) {
  // 🔧 CORREÇÃO: Limpar JID se vier com formato UUID|JID
  let cleanedRemoteJid = remoteJid;
  if (remoteJid.includes('|')) {
    const parts = remoteJid.split('|');
    cleanedRemoteJid = parts[parts.length - 1]; // Pegar a última parte (o JID real)
    console.log(`🔧 [findMessages] JID limpo de formato UUID|JID: ${remoteJid} -> ${cleanedRemoteJid}`);
  }
  
  console.log(`🔍 [findMessages] Buscando mensagens no banco para ${cleanedRemoteJid} (original: ${remoteJid})`);
  
  try {
    let conversationId = null;
    let actualJid = cleanedRemoteJid; // JID real a ser usado nas mensagens
    // Verificar se remoteJid é um UUID (ID da conversa) ou JID (telefone)
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanedRemoteJid);

    if (isUuid) {
        // Se for UUID, assumimos que é o ID da conversa
        console.log('🔍 [findMessages] Input é UUID, assumindo ID da conversa');
        conversationId = cleanedRemoteJid;
        
        // 🔧 CORREÇÃO: Buscar o JID real da conversa quando recebemos apenas o LID
        const { data: conversation } = await supabase
          .from('mod_comercial_atendimento_chat_conversations')
          .select('id, whatsapp_id')
          .eq('id', cleanedRemoteJid)
          .maybeSingle();
        
        if (conversation?.whatsapp_id) {
          // 🔧 CORREÇÃO: Limpar JID se vier com formato UUID|JID
          let cleanedJid = conversation.whatsapp_id;
          if (cleanedJid.includes('|')) {
            const parts = cleanedJid.split('|');
            cleanedJid = parts[parts.length - 1]; // Pegar a última parte (o JID real)
            console.log(`🔧 [findMessages] JID limpo de formato UUID|JID: ${conversation.whatsapp_id} -> ${cleanedJid}`);
          }
          actualJid = cleanedJid;
          console.log(`✅ [findMessages] JID real encontrado: ${actualJid}`);
        } else {
          console.warn(`⚠️ [findMessages] Conversa encontrada mas sem whatsapp_id`);
        }
    } else {
        // Tenta buscar por whatsapp_id (que é o JID)
        let { data: conversation } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('id, whatsapp_id')
        .eq('whatsapp_id', cleanedRemoteJid)
        .maybeSingle();

        // Se não achou, tenta buscar removendo sufixos ou buscando parcial
        if (!conversation) {
            const phoneOnly = cleanedRemoteJid.split('@')[0];
            const { data: conversationByPhone } = await supabase
                .from('mod_comercial_atendimento_chat_conversations')
                .select('id, whatsapp_id')
                .ilike('whatsapp_id', `${phoneOnly}%`)
                .maybeSingle();
            
            conversation = conversationByPhone;
        }
        
        if (conversation) {
            conversationId = conversation.id;
            // Garantir que usamos o JID correto da conversa
            if (conversation.whatsapp_id) {
              // 🔧 CORREÇÃO: Limpar JID se vier com formato UUID|JID
              let cleanedJid = conversation.whatsapp_id;
              if (cleanedJid.includes('|')) {
                const parts = cleanedJid.split('|');
                cleanedJid = parts[parts.length - 1];
                console.log(`🔧 [findMessages] JID limpo de formato UUID|JID: ${conversation.whatsapp_id} -> ${cleanedJid}`);
              }
              actualJid = cleanedJid;
            }
        }
    }

    if (!conversationId) {
      console.warn(`⚠️ [findMessages] Conversa não encontrada no banco para ${remoteJid}`);
      return [];
    }

    console.log(`✅ [findMessages] ID da conversa encontrado: ${conversationId}, JID: ${actualJid}`);

    const limit = opts?.limit ?? 200;
    
    // 🔍 DEBUG: Log detalhado da query
    console.log('🔍 [findMessages] Executando query:', {
      table: 'mod_comercial_atendimento_chat_conversations_messages',
      conversationId,
      limit
    });
    
    // 🔧 CORREÇÃO: Tentar múltiplas estratégias de busca
    let messages = null;
    let msgsError = null;
    
    // Estratégia 1: Buscar por conversation_id (padrão)
    const query = supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false })
      .limit(limit);

    const result = await query;
    messages = result.data;
    msgsError = result.error;

    // 🔧 CORREÇÃO: Se não encontrou mensagens, tentar buscar sem filtro de ordem para verificar se há dados
    if ((!messages || messages.length === 0) && !msgsError) {
      console.warn('⚠️ [findMessages] Nenhuma mensagem encontrada com order by, tentando sem order:', {
        conversationId
      });
      
      const result2 = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .limit(limit);
      
      if (result2.data && result2.data.length > 0) {
        console.log('✅ [findMessages] Mensagens encontradas sem order by:', result2.data.length);
        messages = result2.data.sort((a, b) => {
          const timeA = new Date(a.ts_message || a.created_at || 0).getTime();
          const timeB = new Date(b.ts_message || b.created_at || 0).getTime();
          return timeB - timeA; // Mais recentes primeiro
        });
      }
    }

    if (msgsError) {
      console.error('❌ [findMessages] Erro ao buscar mensagens:', {
        error: msgsError,
        code: msgsError.code,
        message: msgsError.message,
        details: msgsError.details,
        hint: msgsError.hint,
        conversationId
      });
      
      // 🔧 CORREÇÃO: Se erro de permissão, tentar buscar apenas campos básicos
      if (msgsError.code === 'PGRST116' || msgsError.message?.includes('permission') || msgsError.message?.includes('RLS')) {
        console.warn('⚠️ [findMessages] Erro de permissão detectado, tentando query simplificada');
        const simpleResult = await supabase
          .from('mod_comercial_atendimento_chat_conversations_messages')
          .select('id, conversation_id, content, created_at, message_type, is_from_me')
          .eq('conversation_id', conversationId)
          .limit(limit);
        
        if (simpleResult.data && simpleResult.data.length > 0) {
          console.log('✅ [findMessages] Mensagens encontradas com query simplificada:', simpleResult.data.length);
          messages = simpleResult.data;
          msgsError = null;
        }
      } else {
        throw msgsError;
      }
    }

    console.log(`✅ [findMessages] ${messages?.length || 0} mensagens encontradas`);
    
    // 🔍 DEBUG: Se não há mensagens, verificar se a conversa existe e tem mensagens
    if (!messages || messages.length === 0) {
      console.warn('⚠️ [findMessages] NENHUMA MENSAGEM ENCONTRADA!', {
        conversationId,
        actualJid,
        limit,
        suggestion: 'Verificar se há mensagens na tabela para este conversation_id'
      });
      
      // 🔍 DEBUG: Tentar contar total de mensagens para esta conversa
      const { count, error: countError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .select('*', { count: 'exact', head: true })
        .eq('conversation_id', conversationId);
      
      console.log('🔍 [findMessages] Contagem total de mensagens:', {
        count,
        countError: countError ? {
          code: countError.code,
          message: countError.message,
          details: countError.details,
          hint: countError.hint
        } : null,
        conversationId,
        conversationIdType: typeof conversationId
      });
      
      // 🔧 CORREÇÃO: Se não há mensagens mas a conversa tem last_message, criar mensagem sintética
      if (count === 0) {
        console.warn('⚠️ [findMessages] Nenhuma mensagem encontrada, verificando se há last_message na conversa');
        
        const { data: convData } = await supabase
          .from('mod_comercial_atendimento_chat_conversations')
          .select('id, whatsapp_id, last_message, last_message_at')
          .eq('id', conversationId)
          .maybeSingle();
        
        if (convData?.last_message && convData?.last_message_at) {
          console.log('✅ [findMessages] Conversa tem last_message, criando mensagem sintética:', {
            lastMessage: convData.last_message,
            lastMessageAt: convData.last_message_at
          });
          
          // Criar mensagem sintética a partir do last_message
          const syntheticMessage = {
            id: `synthetic-${conversationId}`,
            conversation_id: conversationId,
            whatsapp_message_id: `synthetic-${Date.now()}`,
            content: convData.last_message,
            created_at: convData.last_message_at,
            message_type: 'text',
            is_from_me: false,
            sender_name: null,
            media_url: null
          };
          
          messages = [syntheticMessage];
          console.log('✅ [findMessages] Mensagem sintética criada:', syntheticMessage);
        } else {
          // 🔍 DEBUG: Se count é 0, verificar se há mensagens com outros conversation_ids relacionados
          console.warn('⚠️ [findMessages] Contagem retornou 0 - verificando se há mensagens relacionadas');
          
          // Buscar todas as mensagens para ver se há alguma com conversation_id similar
          const { data: allMessages, error: allError } = await supabase
            .from('mod_comercial_atendimento_chat_conversations_messages')
            .select('conversation_id, id, created_at')
            .limit(10);
          
          console.log('🔍 [findMessages] Amostra de conversation_ids na tabela:', {
            sampleConversationIds: allMessages?.map(m => m.conversation_id).slice(0, 5),
            totalSamples: allMessages?.length || 0,
            allError: allError ? {
              code: allError.code,
              message: allError.message
            } : null
          });
        }
      }
      
      // 🔍 DEBUG: Se count é null ou undefined, pode ser problema de RLS
      if (count === null || count === undefined) {
        console.warn('⚠️ [findMessages] Contagem retornou null/undefined - possível problema de RLS ou permissão');
        
        // Tentar buscar uma mensagem diretamente para ver se há problema de permissão
        const { data: sampleMsg, error: sampleError } = await supabase
          .from('mod_comercial_atendimento_chat_conversations_messages')
          .select('id')
          .eq('conversation_id', conversationId)
          .limit(1)
          .maybeSingle();
        
        console.log('🔍 [findMessages] Teste de busca direta:', {
          foundSample: !!sampleMsg,
          sampleError: sampleError ? {
            code: sampleError.code,
            message: sampleError.message
          } : null
        });
      }
      
      // 🔍 DEBUG: Verificar se a conversa existe
      const { data: convCheck } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('id, whatsapp_id')
        .eq('id', conversationId)
        .maybeSingle();
      
      console.log('🔍 [findMessages] Verificação da conversa:', {
        conversationExists: !!convCheck,
        conversationWhatsappId: convCheck?.whatsapp_id
      });
    }
    if (messages && messages.length > 0) {
      console.log('📋 [findMessages] Amostra message[0] (DB):', messages[0]);
    }
    
    // Retornar formato compatível com Evolution API para o mapToLiveMsgs funcionar
    return messages?.map(msg => {
      // Garantir que o conteúdo esteja disponível em vários lugares para o parser
      const content = msg.content || '';
      
      // 🔧 CORREÇÃO: Usar o JID real (actualJid) em vez do remoteJid original
      // Isso garante que mesmo quando recebemos apenas LID, as mensagens tenham o JID correto
      return {
        key: {
          id: msg.whatsapp_message_id,
          fromMe: msg.is_from_me,
          remoteJid: actualJid // Usar JID real em vez do input original
        },
        messageTimestamp: new Date(msg.created_at).getTime() / 1000,
        pushName: msg.sender_name,
        message: {
          // Forçar o conteúdo como conversation/text como fallback seguro
          conversation: content,
          extendedTextMessage: { text: content },
          
          // Mapeamentos específicos de tipo
          imageMessage: msg.message_type === 'image' ? { url: msg.media_url, caption: content } : undefined,
          videoMessage: msg.message_type === 'video' ? { url: msg.media_url, caption: content } : undefined,
          audioMessage: msg.message_type === 'audio' ? { url: msg.media_url } : undefined,
          documentMessage: msg.message_type === 'document' ? { url: msg.media_url, caption: content } : undefined,
        }
      };
    }) || [];

  } catch (error) {
    console.error("❌ [findMessages] Erro geral:", error);
    return [];
  }
}

export function mapToLiveMsgs(instance: string, requestedJid: string, items: unknown[]): LiveMsg[] {
  if (!Array.isArray(items)) {
    console.warn('⚠️ [mapToLiveMsgs] items não é um array:', typeof items, items);
    return [];
  }
  
  if (items.length === 0) {
    console.log('ℹ️ [mapToLiveMsgs] Array vazio recebido');
    return [];
  }
  
  console.log(`🔍 [mapToLiveMsgs] Mapeando ${items.length} mensagens`, {
    instance,
    requestedJid,
    sampleItem: items[0] ? {
      hasKey: !!items[0].key,
      hasMessage: !!items[0].message,
      keyStructure: items[0].key ? Object.keys(items[0].key) : null,
      messageStructure: items[0].message ? Object.keys(items[0].message) : null,
      messageContent: items[0].message?.conversation?.substring(0, 50) || items[0].message?.extendedTextMessage?.text?.substring(0, 50) || 'sem conteúdo',
      hasConversation: !!items[0].message?.conversation,
      hasExtendedText: !!items[0].message?.extendedTextMessage
    } : null
  });
  
  return items.map((m: unknown, index: number) => {
    const tsSec = m?.messageTimestamp ?? m?.timestamp ?? m?.ts ?? Date.now()/1000;
    const msgId = m?.key?.id ?? m?.id ?? crypto.randomUUID();
    const fromMe = m?.key?.fromMe ?? false;
    const rawRemoteJid = m?.key?.remoteJid ?? requestedJid;
    const type = detectType(m);
    const text = extractText(m);
    
    // 🔍 DEBUG: Log se mensagem não tem texto mas deveria ter
    if (!text && type === 'text' && index === 0) {
      console.warn('⚠️ [mapToLiveMsgs] Mensagem de texto sem conteúdo:', {
        messageStructure: m?.message,
        hasConversation: !!m?.message?.conversation,
        hasExtendedText: !!m?.message?.extendedTextMessage
      });
    }
    
    const mappedMsg = {
      instance,
      msgId,
      remoteJid: rawRemoteJid,
      direction: fromMe ? "out" : "in",
      messageType: type,
      text,
      mediaUrl: extractMediaUrl(m),
      waTs: new Date(Number(tsSec) * 1000).toISOString(),
      raw: m 
    } as LiveMsg;
    
    // 🔍 DEBUG: Log da primeira mensagem mapeada
    if (index === 0) {
      console.log('🔍 [mapToLiveMsgs] Primeira mensagem mapeada:', {
        msgId: mappedMsg.msgId?.slice(-6),
        remoteJid: mappedMsg.remoteJid?.substring(0, 20),
        messageType: mappedMsg.messageType,
        hasText: !!mappedMsg.text,
        textPreview: mappedMsg.text?.substring(0, 50),
        waTs: mappedMsg.waTs
      });
    }
    
    return mappedMsg;
  });
}

function detectType(m: unknown): LiveMsg["messageType"] {
  const msg = m?.message ?? {};
  
  if (msg.imageMessage) return "image";
  if (msg.audioMessage) return "audio";
  if (msg.videoMessage) return "video";
  if (msg.documentMessage) return "document";
  if (msg.conversation || msg.extendedTextMessage?.text) return "text";
  
  if (msg.stickerMessage) return "sticker";
  if (msg.locationMessage) return "location";
  if (msg.contactMessage) return "contact";
  
  return "unknown";
}

function extractText(m: unknown) {
  const msg = m?.message ?? {};
  
  const text = msg.extendedTextMessage?.text ?? 
         msg.conversation ?? 
         msg.imageMessage?.caption ??
         msg.videoMessage?.caption ??
         msg.documentMessage?.caption ??
         msg.stickerMessage?.caption ??
         null;
  
  // 🔍 DEBUG: Log se não encontrou texto mas deveria ter
  if (!text && (msg.conversation || msg.extendedTextMessage)) {
    console.warn('⚠️ [extractText] Texto não encontrado mas estrutura existe:', {
      hasConversation: !!msg.conversation,
      conversationValue: msg.conversation,
      hasExtendedText: !!msg.extendedTextMessage,
      extendedTextValue: msg.extendedTextMessage?.text,
      messageKeys: Object.keys(msg)
    });
  }
  
  return text;
}

function extractMediaUrl(m: unknown) {
  const msg = m?.message ?? {};
  
  if (msg.imageMessage) return msg.imageMessage.url;
  if (msg.videoMessage) return msg.videoMessage.url;
  if (msg.audioMessage) return msg.audioMessage.url;
  if (msg.documentMessage) return msg.documentMessage.url;
  
  return null;
}
