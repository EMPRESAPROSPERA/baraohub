import { useEffect, useRef, useState } from "react";
import { findChats } from "../services/bootstrap";
import { SUPABASE_PUBLISHABLE_KEY as SUPABASE_ANON_KEY_CONST, SUPABASE_URL as SUPABASE_URL_CONST } from "@/integrations/supabase/client";
import type { ConversationListItem } from "../types/index";
import { debug } from '@/core/modules/debug-control';

interface UseChatsOptions {
  upsertInline?: boolean;
  deferWork?: boolean;
}

function scheduleIdle(fn: () => void) {
  try {
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      // @ts-ignore
      return (window as unknown).requestIdleCallback(fn, { timeout: 1000 });
    }
  } catch {}
  return setTimeout(fn, 0);
}

export function useChats(instance: string, options?: UseChatsOptions) {
  const [chats, setChats] = useState<ConversationListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<unknown>({});

  useEffect(() => {
    if (!instance) {
      setChats([]);
      setError("Nenhuma instância fornecida");
      return;
    }

    (async () => {
      setLoading(true);
      setError(null);
      
      try {
        debug.api('Buscando chats para instância:', instance);
        
        // 1) Hidratar cache antes (SWR)
        const cacheKey = `wa:chats:${instance}`;
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed)) setChats(parsed);
          } catch {}
        }

        // 2) Buscar remoto
        const res = await findChats(instance, {});
        debug.api('Resposta bruta da Evolution:', res);
        
        // Normalizar conforme o retorno da sua Evolution:
        // garanta que tenha 'remoteJid' e 'name' no objeto final
        let chatsArray = [];
        
        // 🔍 CORREÇÃO: Verificar estrutura {success, data, stats}
        if (res?.success && res?.data?.chats) {
          debug.api('✅ Usando estrutura success/data/chats');
          chatsArray = res.data.chats;
        } else if (res?.success && Array.isArray(res?.data)) {
          debug.api('✅ Usando estrutura success/data (array direto)');
          chatsArray = res.data;
        } else if (Array.isArray(res?.chats)) {
          debug.api('✅ Usando res.chats (array direto)');
          chatsArray = res.chats;
        } else if (Array.isArray(res)) {
          debug.api('✅ Usando res como array direto');
          chatsArray = res;
        } else {
          debug.api('⚠️ Nenhuma estrutura de chats encontrada, usando array vazio');
          chatsArray = [];
        }
        
        const list: ConversationListItem[] = chatsArray
          .map((c: unknown) => {
            const rawId = c?.id ?? c?.lid ?? null; // Logical ID quando não houver JID
            const rawJid = c?.jid ?? c?.remoteJid ?? null; // JID quando existir
            const isValidJid = typeof rawJid === 'string' && rawJid.includes('@');
            const last = c?.lastMessage || c?.conv_last_message || null;
            const lastText =
              typeof last === 'string'
                ? last
                : last?.msg_content?.conversation || last?.msg_content?.extendedTextMessage?.text || last?.caption || last?.text || undefined;
            const lastTime =
              last?.messageTimestamp || last?.timestamp || c?.updatedAt || c?.lastMessageTimestamp || undefined;
            const unreadCount = c?.unreadCount ?? c?.unread ?? 0;
            const profilePicUrl = c?.profilePicUrl || c?.profilePic || c?.thumb || undefined;

            const phoneFromJid = isValidJid ? formatPhoneNumber(String(rawJid).split('@')[0]) : undefined;


            function formatPhoneNumber(num: string): string {
              // Remove tudo que não for dígito
              const digits = num.replace(/\D/g, '');
            
              // Formata como +55 (DDD) 9XXXX-XXXX
              if (digits.length === 13 && digits.startsWith('55')) {
                // +55 15 99119-7866
                return `+${digits[0]}${digits[1]} ${digits.slice(2, 4)} ${digits.slice(4, 9)}-${digits.slice(9)}`;
              }
            
              // Fallback: retorna apenas com +
              return `+${digits}`;
            }

            const item: ConversationListItem = {
              id: rawJid || rawId || `${Date.now()}-${Math.random()}`, // ID único obrigatório
              remoteJid: isValidJid ? rawJid : ("" as string),
              lid: rawId || undefined,
              name: c?.name ?? c?.formattedTitle ?? c?.pushName ?? phoneFromJid ?? rawId ?? 'Contato',
              pushName: c?.pushName,
              unreadCount,
              lastMessage: lastText,
              lastMessageTime: lastTime ? new Date(Number(lastTime) * (String(lastTime).length === 10 ? 1000 : 1)) : undefined,
              isGroup: typeof rawJid === 'string' ? rawJid.includes('@g.us') : false,
              participantCount: c?.participantCount ?? c?.size ?? undefined,
              lastMessageType: last?.messageType || last?.type || undefined,
              isArchived: c?.isArchived ?? false,
              isMuted: c?.isMuted ?? false,
              isPinned: c?.isPinned ?? false,
              profilePicUrl,
            };
            return item;
          })
          .filter((c: ConversationListItem) => !!(c.remoteJid || c.lid));
        
        debug.api('Chats normalizados:', list);
        
        // Mesclar incrementalmente com cache existente para evitar flicker
        setChats((prev) => {
          if (!prev?.length) return list;
          const byJid = new Map(prev.map(c => [c.remoteJid || c.lid, c]));
          for (const it of list) {
            byJid.set(it.remoteJid || it.lid, { ...(byJid.get(it.remoteJid || it.lid) || {}), ...it });
          }
          return Array.from(byJid.values());
        });
        
        // 3) Persistir cache (deferido quando possível)
        scheduleIdle(() => {
          try { localStorage.setItem(cacheKey, JSON.stringify(list)); } catch {}
        });

        // 4) Popular mapa LID -> JID para resolução posterior (deferido)
        scheduleIdle(() => {
          try {
            const mapKey = `wa:jid-map:${instance}`;
            const existingRaw = localStorage.getItem(mapKey);
            const mapObj = existingRaw ? JSON.parse(existingRaw) : {};
            for (const it of list) {
              if (it.lid && it.remoteJid) {
                mapObj[it.lid] = it.remoteJid;
              }
            }
            localStorage.setItem(mapKey, JSON.stringify(mapObj));
          } catch {}
        });

        // 5) Upsert no Supabase (opcional; por padrão somente via persistência em segundo plano)
        if (options?.upsertInline) {
          try {
            const url = (window as unknown).VITE_SUPABASE_URL || SUPABASE_URL_CONST;
            const key = (window as unknown).VITE_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY_CONST;
            if (!url || !key) return;
            const endpoint = `${url}/functions/v1/upsert-live-conversation`;

            const persistedKey = `wa:upserted:${instance}`;
            let persistedMap: Record<string, boolean> = {};
            try { persistedMap = JSON.parse(localStorage.getItem(persistedKey) || '{}'); } catch {}

            const candidates = list.filter((c: unknown) => (c.remoteJid || c.lid));
            const toUpsert = candidates.filter((c: unknown) => !persistedMap[c.remoteJid || c.lid]);
            if (toUpsert.length === 0) return;

            // Processar em chunks para evitar estouro
            const chunkSize = 50;
            for (let i = 0; i < toUpsert.length; i += chunkSize) {
              const chunk = toUpsert.slice(i, i + chunkSize);
              await Promise.all(chunk.map(async (c: unknown) => {
                const jid = c.remoteJid || c.lid;
                try {
                  await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${key}`,
                      'apikey': key,
                    },
                    body: JSON.stringify({
                      instance,
                      jid,
                      name: c.name,
                      phone: (c.remoteJid || '').split('@')[0],
                      lastMessage: c.lastMessage,
                      lastMessageTime: c.lastMessageTime ? c.lastMessageTime.getTime() : undefined,
                    })
                  });
                  persistedMap[jid] = true;
                } catch {
                  // não marca como persistido se falhar
                }
              }));
              scheduleIdle(() => {
                try { localStorage.setItem(persistedKey, JSON.stringify(persistedMap)); } catch {}
              });
              // pequeno atraso entre chunks para não saturar
              await new Promise(res => setTimeout(res, 300));
            }
          } catch {}
        }
        setDebugInfo({
          rawResponse: res,
          normalizedCount: list.length,
          timestamp: new Date().toISOString()
        });
        
      } catch (err: unknown) {
        console.error('❌ [useChats] Erro ao buscar chats:', err);
        setError(err.msg_content || 'Erro desconhecido ao buscar chats');
        setChats([]);
        setDebugInfo({
          error: err.msg_content,
          timestamp: new Date().toISOString()
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [instance]);

  return { 
    chats, 
    loading, 
    error,
    debugInfo,
    refetch: () => {
      // Forçar re-execução do useEffect
      setChats([]);
      setError(null);
      setDebugInfo({});
    }
  };
}

// Disparador incremental em background a cada 1.5s para upsert
export function useChatsBackgroundPersist(instance: string, chats: ConversationListItem[]) {
  const isRunningRef = useRef(false);

  useEffect(() => {
    if (!instance || chats.length === 0) return;

    const url = (window as unknown).VITE_SUPABASE_URL || '';
    const key = (window as unknown).VITE_SUPABASE_ANON_KEY || '';
    if (!url || !key) return;
    const endpoint = `${url}/functions/v1/upsert-live-conversation`;

    const interval = setInterval(async () => {
      if (isRunningRef.current) return;
      isRunningRef.current = true;
      try {
        // mapa de já persistidos e ponteiro de avanço
        const persistedKey = `wa:upserted:${instance}`;
        const pointerKey = `wa:upsert-index:${instance}`;
        let persistedMap: Record<string, boolean> = {};
        try { persistedMap = JSON.parse(localStorage.getItem(persistedKey) || '{}'); } catch {}
        let start = 0;
        try { start = parseInt(localStorage.getItem(pointerKey) || '0', 10) || 0; } catch {}

        const batchSize = Math.min(25, chats.length);
        if (batchSize === 0) return;

        // Montar janela circular
        const windowItems: ConversationListItem[] = [];
        for (let i = 0; i < batchSize; i++) {
          const idx = (start + i) % chats.length;
          windowItems.push(chats[idx]);
        }

        const toUpsert = windowItems.filter((c) => {
          const id = c.remoteJid || c.lid;
          return id && !persistedMap[id];
        });

        if (toUpsert.length > 0) {
          await Promise.all(toUpsert.map(async (c) => {
            const jid = c.remoteJid || c.lid;
            try {
              await fetch(endpoint, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${key}`,
                  'apikey': key,
                },
                body: JSON.stringify({
                  instance,
                  jid,
                  name: c.name,
                  phone: (c.remoteJid || '').split('@')[0],
                  lastMessage: c.lastMessage,
                  lastMessageTime: c.lastMessageTime ? c.lastMessageTime.getTime() : undefined,
                })
              });
              persistedMap[jid!] = true;
            } catch {
              // deixa para próxima rodada
            }
          }));
          scheduleIdle(() => {
            try { localStorage.setItem(persistedKey, JSON.stringify(persistedMap)); } catch {}
          });
        }

        // Avançar ponteiro para próxima janela (sempre avança para evitar travar nos 25 primeiros)
        const nextStart = (start + batchSize) % chats.length;
        scheduleIdle(() => {
          try { localStorage.setItem(pointerKey, String(nextStart)); } catch {}
        });
      } finally {
        isRunningRef.current = false;
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [instance, chats.length]);
}
