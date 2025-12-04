import type { LiveMsg } from "../types/LiveMsg";
import { supabase } from "@/integrations/supabase/client";

// Função auxiliar para mapear mensagens do banco para o formato LiveMsg
function mapDbMessageToLiveMsg(msg: any): LiveMsg {
  return {
    instance: msg.instance_id, // Ajuste conforme necessário
    msgId: msg.whatsapp_message_id || msg.id,
    remoteJid: msg.conversation_id, // Ou buscar o remote_jid da conversa
    direction: msg.is_from_me ? "out" : "in",
    messageType: (msg.message_type || 'text') as LiveMsg['messageType'],
    text: msg.content,
    mediaUrl: msg.media_url,
    waTs: msg.created_at || msg.ts_message,
    raw: msg // Manter dados brutos para debug
  };
}

export async function findChats(instance: string, body: any = {}) {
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

export async function findContacts(instance: string, body: any = {}) {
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

export async function findMessages(instance: string, remoteJid: string, opts?: { limit?: number; cursor?: string | null; page?: number }) {
  console.log(`🔍 [findMessages] Buscando mensagens no banco para ${remoteJid}`);
  
  try {
    let conversationId = null;
    // Verificar se remoteJid é um UUID (ID da conversa) ou JID (telefone)
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(remoteJid);

    if (isUuid) {
        // Se for UUID, assumimos que é o ID da conversa
        console.log('🔍 [findMessages] Input é UUID, assumindo ID da conversa');
        conversationId = remoteJid;
    } else {
        // Tenta buscar por whatsapp_id (que é o JID)
        let { data: conversation } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('id')
        .eq('whatsapp_id', remoteJid)
        .maybeSingle();

        // Se não achou, tenta buscar removendo sufixos ou buscando parcial
        if (!conversation) {
            const phoneOnly = remoteJid.split('@')[0];
            const { data: conversationByPhone } = await supabase
                .from('mod_comercial_atendimento_chat_conversations')
                .select('id')
                .ilike('whatsapp_id', `${phoneOnly}%`)
                .maybeSingle();
            
            conversation = conversationByPhone;
        }
        
        if (conversation) {
            conversationId = conversation.id;
        }
    }

    if (!conversationId) {
      console.warn(`⚠️ [findMessages] Conversa não encontrada no banco para ${remoteJid}`);
      return [];
    }

    console.log(`✅ [findMessages] ID da conversa encontrado: ${conversationId}`);

    const limit = opts?.limit ?? 200;
    
    let query = supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: false }) // Mais recentes primeiro
      .limit(limit);

    const { data: messages, error: msgsError } = await query;

    if (msgsError) {
      console.error('❌ [findMessages] Erro ao buscar mensagens:', msgsError);
      throw msgsError;
    }

    console.log(`✅ [findMessages] ${messages?.length || 0} mensagens encontradas`);
    if (messages && messages.length > 0) {
      console.log('📋 [findMessages] Amostra message[0] (DB):', messages[0]);
    }
    
    // Retornar formato compatível com Evolution API para o mapToLiveMsgs funcionar
    return messages?.map(msg => {
      // Garantir que o conteúdo esteja disponível em vários lugares para o parser
      const content = msg.content || '';
      
      return {
        key: {
          id: msg.whatsapp_message_id,
          fromMe: msg.is_from_me,
          remoteJid: remoteJid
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

export function mapToLiveMsgs(instance: string, requestedJid: string, items: any[]): LiveMsg[] {
  if (!Array.isArray(items)) return [];
  return items.map((m: any) => {
    const tsSec = m?.messageTimestamp ?? m?.timestamp ?? m?.ts ?? Date.now()/1000;
    const msgId = m?.key?.id ?? m?.id ?? crypto.randomUUID();
    const fromMe = m?.key?.fromMe ?? false;
    const rawRemoteJid = m?.key?.remoteJid ?? requestedJid;
    const type = detectType(m);
    
    return {
      instance,
      msgId,
      remoteJid: rawRemoteJid,
      direction: fromMe ? "out" : "in",
      messageType: type,
      text: extractText(m),
      mediaUrl: extractMediaUrl(m),
      waTs: new Date(Number(tsSec) * 1000).toISOString(),
      raw: m 
    } as LiveMsg;
  });
}

function detectType(m: any): LiveMsg["messageType"] {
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

function extractText(m: any) {
  const msg = m?.message ?? {};
  
  return msg.extendedTextMessage?.text ?? 
         msg.conversation ?? 
         msg.imageMessage?.caption ??
         msg.videoMessage?.caption ??
         msg.documentMessage?.caption ??
         msg.stickerMessage?.caption ??
         null;
}

function extractMediaUrl(m: any) {
  const msg = m?.message ?? {};
  
  if (msg.imageMessage) return msg.imageMessage.url;
  if (msg.videoMessage) return msg.videoMessage.url;
  if (msg.audioMessage) return msg.audioMessage.url;
  if (msg.documentMessage) return msg.documentMessage.url;
  
  return null;
}
