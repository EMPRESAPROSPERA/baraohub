import type { LiveMsg } from "../types/LiveMsg";
import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/integrations/supabase/client";

// Removendo a variável BASE já que vamos usar o SDK
// const BASE = import.meta.env.VITE_EDGE_BASE!; // ex.: VITE_EDGE_BASE="https://<projeto>.functions.supabase.co/evo-proxy"

type EvoMessage = any; // tipar conforme sua Evolution

async function callEvoProxyPath<T = any>(subpath: string, body: any): Promise<T> {
  const url = `${SUPABASE_URL.replace(/\/$/, "")}/functions/v1/evo-proxy/${subpath}`;
  console.log('🔍 [callEvoProxyPath] Fazendo requisição:', {
    url,
    method: 'POST',
    body: body || {}
  });
  
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      "apikey": SUPABASE_PUBLISHABLE_KEY,
    },
    body: JSON.stringify(body || {}),
  });
  
  console.log('🔍 [callEvoProxyPath] Resposta recebida:', {
    status: res.status,
    statusText: res.statusText,
    ok: res.ok,
    headers: Object.fromEntries(res.headers.entries())
  });
  
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.log('🔍 [callEvoProxyPath] ❌ Erro na resposta:', text);
    throw new Error(`${subpath}: ${res.status} ${res.statusText} ${text || ""}`.trim());
  }
  
  const jsonData = await res.json();
  console.log('🔍 [callEvoProxyPath] ✅ JSON parseado:', {
    tipo: typeof jsonData,
    isArray: Array.isArray(jsonData),
    keys: jsonData ? Object.keys(jsonData) : 'null/undefined',
    amostra: jsonData
  });
  
  return jsonData as Promise<T>;
}

export async function findChats(instance: string, body: any = {}) {
  console.log('🔍 [findChats] Iniciando busca de chats:', { instance, body });
  
  // Usando o SDK do Supabase que já inclui o Authorization automaticamente
  // 1) Caminho atual suportado pelo Edge Function
  try {
    console.log('🔍 [findChats] Tentativa 1: callEvoProxyPath("find-chats")');
    const result = await callEvoProxyPath("find-chats", { instance, ...body });
    console.log('🔍 [findChats] ✅ Sucesso na tentativa 1:', {
      tipo: typeof result,
      isArray: Array.isArray(result),
      keys: result ? Object.keys(result) : 'null/undefined',
      amostra: result
    });
    return result;
  } catch (e) {
    console.log('🔍 [findChats] ❌ Falha na tentativa 1:', e);
    // continua para fallbacks
  }

  // 2) Fallbacks por nome de função
  const candidates = [
    { name: "evo-proxy", body: { action: "find-chats", instance, ...body } },
    { name: "find-chats", body: { instance, ...body } },
    { name: "evo-proxy-find-chats", body: { instance, ...body } },
  ];

  let lastError: any = null;
  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    console.log(`🔍 [findChats] Tentativa ${i + 2}: ${cand.name}`);
    try {
      const { data, error } = await supabase.functions.invoke(cand.name, { body: cand.body });
      if (!error && data) {
        console.log(`🔍 [findChats] ✅ Sucesso na tentativa ${i + 2}:`, {
          tipo: typeof data,
          isArray: Array.isArray(data),
          keys: data ? Object.keys(data) : 'null/undefined',
          amostra: data
        });
        return data;
      }
      console.log(`🔍 [findChats] ❌ Falha na tentativa ${i + 2}:`, error);
      lastError = error;
    } catch (e) {
      console.log(`🔍 [findChats] ❌ Erro na tentativa ${i + 2}:`, e);
      lastError = e;
    }
  }
  throw new Error(`findChats: ${(lastError && lastError.message) || "Function not found"}`);
}

export async function findContacts(instance: string, body: any = {}) {
  console.log('🔍 [findContacts] Iniciando busca de contatos:', {instance, body});
  
  // Usando o SDK do Supabase que já inclui o Authorization automaticamente
  // 1) Caminho atual suportado pelo Edge Function
  try {
    console.log('🔍 [findContacts] Tentativa 1: callEvoProxyPath("find-contacts")');
    const result = await callEvoProxyPath("find-contacts", { instance, ...body });
    console.log('🔍 [findContacts] ✅ Sucesso na tentativa 1:', {
      tipo: typeof result,
      isArray: Array.isArray(result),
      keys: result ? Object.keys(result) : 'null/undefined',
      amostra: result
    });
    return result;
  } catch (e) {
    console.log('🔍 [findContacts] ❌ Falha na tentativa 1:', e);
    // continua para fallbacks
  }

  // 2) Fallbacks por nome de função
  const candidates = [
    { name: "evo-proxy", body: { action: "find-contacts", instance, ...body } },
    { name: "find-contacts", body: { instance, ...body } },
    { name: "evo-proxy-find-contacts", body: { instance, ...body } },
  ];

  let lastError: any = null;
  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    console.log(`🔍 [findContacts] Tentativa ${i + 2}: ${cand.name}`);
    try {
      const { data, error } = await supabase.functions.invoke(cand.name, { body: cand.body });
      if (!error && data) {
        console.log(`🔍 [findContacts] ✅ Sucesso na tentativa ${i + 2}:`, {
          tipo: typeof data,
          isArray: Array.isArray(data),
          keys: data ? Object.keys(data) : 'null/undefined',
          amostra: data
        });
        return data;
      }
      console.log(`🔍 [findContacts] ❌ Falha na tentativa ${i + 2}:`, error);
      lastError = error;
    } catch (e) {
      console.log(`🔍 [findContacts] ❌ Erro na tentativa ${i + 2}:`, e);
      lastError = e;
    }
  }
  throw new Error(`findContacts: ${(lastError && lastError.message) || "Function not found"}`);
}

export async function extractContacts(instance: string, maxPages?: number, maxMessagesPerPage?: number) {
  try {
    const response = await callEvoProxyPath("extract-contacts", {
      instance,
      maxPages: maxPages || 10,
      maxMessagesPerPage: maxMessagesPerPage || 50
    });
    
    if (response?.success && Array.isArray(response.contacts)) {
      return {
        success: true,
        contacts: response.contacts,
        stats: response.stats
      };
    } else {
      throw new Error("Resposta inválida da API");
    }
  } catch (error) {
    console.error("🔍 [extractContacts] Erro:", error);
    throw new Error(`extractContacts: ${error.message}`);
  }
}

export async function findLastMessage(instance: string, remoteJid: string, limit?: number) {
  try {
    // USAR API DIRETA COMO NO N8N (que funciona)
    console.log(`🔍 [findLastMessage] Usando API direta findChats para ${remoteJid}`);
    
    const response = await fetch(`https://api.chatprospero.com.br/chat/findChats/${instance}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': 'd886b9705637e98de422c683b5ce84d6'
      },
      body: JSON.stringify({
        where: {
          remoteJid: remoteJid
        }
      })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log(`🔍 [findLastMessage] Resposta da API:`, data);
    
    // Processar resposta no formato do n8n
    if (Array.isArray(data) && data.length > 0) {
      const chat = data[0]; // Primeiro (e único) chat encontrado
      
      if (!chat.lastMessage) {
        return {
          success: false,
          error: "Nenhuma mensagem encontrada para este contato"
        };
      }
      
      // A última mensagem já está em chat.lastMessage
      const lastMessage = chat.lastMessage;
      
      // Verificar se a mensagem foi enviada pelo contato (fromMe: false)
      if (lastMessage.key?.fromMe === true) {
        return {
          success: false,
          error: "Última mensagem foi enviada por nós, não pelo contato"
        };
      }
      
      const timestamp = lastMessage.messageTimestamp || lastMessage.timestamp || 0;
      const lastMessageDate = new Date(timestamp * 1000).toISOString();
      
      return {
        success: true,
        data: {
          lastMessage: lastMessage,
          remoteJid: remoteJid,
          timestamp: timestamp,
          messageType: lastMessage.messageType || 'unknown'
        },
        stats: {
          messagesFound: 1,
          lastMessageDate: lastMessageDate,
          remoteJid: remoteJid
        }
      };
    } else {
      return {
        success: false,
        error: "Nenhum chat encontrado para este contato"
      };
    }
  } catch (error) {
    console.error("🔍 [findLastMessage] Erro:", error);
    throw new Error(`findLastMessage: ${error.message}`);
  }
}

export async function findMessages(instance: string, remoteJid: string, opts?: { limit?: number; cursor?: string | null; page?: number }) {
  // Usando o SDK do Supabase que já inclui o Authorization automaticamente
  const baseBody = {
    instance,
    remoteJid,
    limit: opts?.limit ?? 200,
    cursor: opts?.cursor ?? null,
    page: opts?.page ?? undefined
  };

  // 1) Caminho atual suportado pelo Edge Function
  try {
    return await callEvoProxyPath("find-messages", baseBody);
  } catch (e) {
    // continua para fallbacks
  }

  // 2) Fallbacks por nome de função
  const candidates = [
    { name: "evo-proxy", body: { action: "find-messages", ...baseBody } },
    { name: "find-messages", body: baseBody },
    { name: "evo-proxy-find-messages", body: baseBody },
  ];

  let lastError: any = null;
  for (const cand of candidates) {
    const { data, error } = await supabase.functions.invoke(cand.name, { body: cand.body });
    if (!error && data) return data;
    lastError = error;
  }
  throw new Error(`findMessages: ${(lastError && lastError.message) || "Function not found"}`);
}

// mapeia o formato da Evolution para nosso LiveMsg
export function mapToLiveMsgs(instance: string, requestedJid: string, items: EvoMessage[]): LiveMsg[] {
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
      raw: m // Manter dados brutos para debug
    } as LiveMsg;
  });
}

function detectType(m: any): LiveMsg["messageType"] {
  const msg = m?.message ?? {};
  
  // ✅ DEBUG: Ver todos os tipos de mensagem disponíveis
  if (process.env.NODE_ENV === 'development') {
    console.log('🔍 DEBUG detectType:', {
      msgKeys: Object.keys(msg),
      hasImage: !!msg.imageMessage,
      hasAudio: !!msg.audioMessage,
      hasVideo: !!msg.videoMessage,
      hasDocument: !!msg.documentMessage,
      hasConversation: !!msg.conversation,
      hasExtendedText: !!msg.extendedTextMessage,
      fullMessage: msg
    });
  }
  
  if (msg.imageMessage) return "image";
  if (msg.audioMessage) return "audio";
  if (msg.videoMessage) return "video";
  if (msg.documentMessage) return "document";
  if (msg.conversation || msg.extendedTextMessage?.text) return "text";
  
  // ✅ NOVO: Verificar outros tipos possíveis
  if (msg.stickerMessage) return "sticker";
  if (msg.locationMessage) return "location";
  if (msg.contactMessage) return "contact";
  if (msg.contactsArrayMessage) return "contact";
  if (msg.groupInviteMessage) return "group_invite";
  if (msg.liveLocationMessage) return "location";
  if (msg.pollCreationMessage) return "poll";
  if (msg.pollUpdateMessage) return "poll";
  if (msg.reactionMessage) return "reaction";
  if (msg.protocolMessage) return "protocol";
  
  return "unknown";
}

function extractText(m: any) {
  const msg = m?.message ?? {};
  
  // ✅ DEBUG: Ver estrutura completa da mensagem
  if (process.env.NODE_ENV === 'development') {
    console.log('🔍 DEBUG extractText:', {
      hasMessage: !!m?.message,
      messageKeys: m?.message ? Object.keys(m.message) : 'null',
      extendedTextMessage: msg.extendedTextMessage,
      conversation: msg.conversation,
      fullMessage: m
    });
  }
  
  // ✅ MELHORADO: Extrair texto de vários tipos de mensagem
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
  
  // Função auxiliar para converter directPath em URL completa
  const buildFullUrl = (url: string | null, directPath: string | null): string | null => {
    // Priorizar URL completa se existe
    if (url && url.startsWith('http')) {
      return url;
    }
    
    // Converter directPath em URL do WhatsApp
    if (directPath) {
      // Se directPath já é uma URL completa, usar diretamente
      if (directPath.startsWith('http')) {
        return directPath;
      }
      
      // Construir URL completa do WhatsApp para directPath
      if (directPath.startsWith('/')) {
        return `https://mmg.whatsapp.net${directPath}`;
      }
    }
    
    // Fallback para URL original, mesmo que não seja HTTP
    return url || directPath || null;
  };
  
  // Extrair URL de imagem
  if (msg.imageMessage) {
    return buildFullUrl(msg.imageMessage.url, msg.imageMessage.directPath);
  }
  
  // Extrair URL de vídeo
  if (msg.videoMessage) {
    return buildFullUrl(msg.videoMessage.url, msg.videoMessage.directPath);
  }
  
  // Extrair URL de áudio
  if (msg.audioMessage) {
    return buildFullUrl(msg.audioMessage.url, msg.audioMessage.directPath);
  }
  
  // Extrair URL de documento
  if (msg.documentMessage) {
    return buildFullUrl(msg.documentMessage.url, msg.documentMessage.directPath);
  }
  
  return null;
}

