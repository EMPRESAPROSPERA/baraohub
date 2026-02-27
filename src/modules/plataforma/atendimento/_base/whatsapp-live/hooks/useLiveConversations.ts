import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { ConversationListItem } from '../types/index';
import { debug } from '@/core/modules/debug-control';
import { REALTIME_TABLES, TABLES } from '@/core/utils/supabase-tables';

interface RowAny { [key: string]: unknown }

export function useLiveConversations(instance: string, companyId?: string | null) {
  const [chats, setChats] = useState<ConversationListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    // Permitir buscar todas as conversas quando instance estiver vazio
    if (instance === null || instance === undefined) {
      debug.liveConversations('🚨 useLiveConversations: Instância inválida (null/undefined)');
      setChats([]);
      setError('Instância inválida');
      return;
    }
    
    let isMounted = true;

    async function fetchRows() {
      setLoading(true);
      setError(null);
      try {
        // Buscar TODAS as conversas usando paginação (Supabase limita a 1000 por query)
        const pageSize = 1000;
        let allData: RowAny[] = [];
        let page = 0;
        let hasMore = true;

        while (hasMore && isMounted) {
          // Construir query base
          let query = (supabase as unknown)
            .from(TABLES.CHAT_CONVERSATIONS)
            .select('*');
          
          // Aplicar filtro de empresa sempre (Multi-tenant)
          if (companyId) {
            query = query.eq('hub_company_id', companyId);
          }
          
          // Aplicar filtro por instância apenas se especificada e não vazia
          if (instance && instance.trim() !== '') {
            const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(instance);
            if (isUUID) {
              query = query.eq('instance_id', instance);
            } else {
              query = query.eq('wa_instance_name', instance);
            }
          }
          
          // Aplicar paginação
          const from = page * pageSize;
          const to = (page + 1) * pageSize - 1;
          
          const { data, error } = await query
            // Ordenação inteligente: priorizar conversas com mensagens não lidas
            .order('unread_count', { ascending: false, nullsFirst: false })
            // Depois por última mensagem (mais recente primeiro)
            .order('last_message_at', { ascending: false, nullsFirst: false })
            .range(from, to);

          if (error) throw error;

          if (!data || data.length === 0) {
            hasMore = false;
            break;
          }

          allData = [...allData, ...data];
          
          // Se retornou menos que pageSize, não há mais páginas
          hasMore = data.length === pageSize;
          page++;

          debug.liveConversations(`📄 Página ${page}: ${data.length} conversas (Total acumulado: ${allData.length})`);
        }

        if (!isMounted) return;

        // Filtrar duplicatas por ID antes de mapear
        const uniqueData = allData.filter((item, index, arr) => 
          arr.findIndex(other => other.id === item.id) === index
        );

        // Debug: verificar instâncias das conversas
        debug.liveConversations('✅ Todas as conversas carregadas:', {
          total: uniqueData.length,
          paginas: page,
          instances: [...new Set(uniqueData.map(r => r.wa_instance_name))],
          sampleConversations: uniqueData.slice(0, 3).map(r => ({
            id: (r.id as string)?.slice(-6),
            jid: (r.wa_remote_jid as string)?.slice(-10),
            instance: r.wa_instance_name
          }))
        });

        const mapped: ConversationListItem[] = uniqueData.map((r: unknown) => {
          const lastAt = r.last_message_at
            ? new Date(r.last_message_at)
            : (r.created_at ? new Date(r.created_at) : undefined);
          // Garantir que remoteJid não seja string vazia (usar undefined se vazio)
          const remoteJid = (r.wa_remote_jid && String(r.wa_remote_jid).trim() !== '') 
            ? String(r.wa_remote_jid) 
            : '';
          const clientName: string | undefined = r.contact_name && String(r.contact_name).trim() !== '' ? r.contact_name : undefined;
          const waPushName: string | undefined = r.wa_push_name && String(r.wa_push_name).trim() !== '' ? r.wa_push_name : undefined;
          const profilePic = r.contact_avatar_url || r.avatar_url || null;
          const isGroup = r.metadata?.isGroup ? true : false;
          const participantCount = r.metadata?.participantCount ?? null;
          const remoteUnread = r.unread_count ?? null;
          // Sem JOIN, não temos assigned_to_profile - será buscado depois se necessário
          const assignedToName = undefined;
          return {
            id: r.id, // ✅ ID ÚNICO da base de dados (chave principal)
            remoteJid,
            lid: r.wa_remote_lid || undefined,
            // Ordem de exibição: contact_name → wa_push_name → wa_remote_jid
            name: clientName || waPushName || remoteJid,
            pushName: r.wa_push_name || undefined,
            unreadCount: (r.unread_count ?? remoteUnread ?? 0) as number,
            lastMessage: r.last_message || undefined,
            lastMessageTime: lastAt,
            isGroup,
            participantCount: participantCount ?? undefined,
            // lastMessageType: omitido para evitar conflito de tipos
            profilePicUrl: profilePic || undefined,
            // Novos campos para facilitar badges de vendedor/tags (direto da base)
            assignedTo: r.assigned_to ?? undefined,
            assignedToName,
            tags: r.tags ?? undefined,
            // Categorias/estado para filtros
            conversationCategory: r.category || undefined,
            status: r.status || undefined,
            // Campo da instância para filtro
              instanceName: r.wa_instance_name || r.whatsapp_instance_name || r.metadata?.instance_name || undefined,
              instanceId: r.instance_id || r.metadata?.instance_id || undefined,
            };
          });

        if (isMounted) setChats(mapped);
      } catch (e: unknown) {
        if (isMounted) {
          setError((e as unknown)?.message || (e as unknown)?.msg_content || 'Erro ao carregar conversas');
          setChats([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchRows();

    // Função para atualizar incrementalmente em vez de recarregar tudo
    const updateConversation = (payload: unknown) => {
      if (!isMounted) return;
      
      const { eventType, new: newRecord, old: oldRecord } = payload as unknown;
      debug.realtime(`📡 Realtime update ${TABLES.CHAT_CONVERSATIONS}:`, {
        eventType,
        id: newRecord?.id || oldRecord?.id,
        instance: newRecord?.wa_instance_name || oldRecord?.wa_instance_name
      });

      // Verificar se a conversa pertence à instância atual (ou se não há filtro)
      const recordInstanceId = newRecord?.instance_id || oldRecord?.instance_id;
      const recordInstanceName = newRecord?.wa_instance_name || oldRecord?.wa_instance_name;
      
      if (instance && instance.trim() !== '') {
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(instance);
        if (isUUID) {
          if (recordInstanceId !== instance) return;
        } else {
          if (recordInstanceName !== instance) return;
        }
      }

      setChats((currentChats) => {
        if (eventType === 'DELETE') {
          // Remover conversa
          return currentChats.filter(chat => chat.id !== oldRecord?.id);
        }

        if (eventType === 'INSERT' || eventType === 'UPDATE') {
          // Mapear o novo registro para ConversationListItem
          const lastAt = newRecord.last_message_at
            ? new Date(newRecord.last_message_at)
            : (newRecord.created_at ? new Date(newRecord.created_at) : undefined);
          // Garantir que remoteJid não seja string vazia
          const remoteJid = (newRecord.wa_remote_jid && String(newRecord.wa_remote_jid).trim() !== '') 
            ? String(newRecord.wa_remote_jid) 
            : '';
          const clientName: string | undefined = newRecord.contact_name && String(newRecord.contact_name).trim() !== '' ? newRecord.contact_name : undefined;
          const waPushName: string | undefined = newRecord.wa_push_name && String(newRecord.wa_push_name).trim() !== '' ? newRecord.wa_push_name : undefined;
          const profilePic = newRecord.contact_avatar_url || newRecord.avatar_url || null;
          const isGroup = newRecord.metadata?.isGroup ? true : false;
          const participantCount = newRecord.metadata?.participantCount ?? null;
          const remoteUnread = newRecord.unread_count ?? null;

          const updatedConversation: unknown = {
            id: newRecord.id,
            remoteJid,
            lid: newRecord.wa_remote_lid || undefined,
            name: clientName || waPushName || remoteJid,
            pushName: newRecord.wa_push_name || undefined,
            unreadCount: (newRecord.unread_count ?? remoteUnread ?? 0) as number,
            lastMessage: newRecord.last_message || undefined,
            lastMessageTime: lastAt,
            isGroup,
            participantCount: participantCount ?? undefined,
            profilePicUrl: profilePic || undefined,
            assignedTo: newRecord.assigned_to ?? undefined,
            assignedToName: undefined,
            tags: newRecord.tags ?? undefined,
            conversationCategory: newRecord.category || undefined,
            status: newRecord.status || undefined,
            instanceName: newRecord.wa_instance_name || undefined,
            instanceId: newRecord.instance_id || undefined,
          };

          if (eventType === 'INSERT') {
            // Adicionar nova conversa no início (mais recente primeiro)
            return [updatedConversation, ...currentChats.filter(chat => chat.id !== newRecord.id)];
          } else {
            // Atualizar conversa existente
            const existingIndex = currentChats.findIndex(chat => chat.id === newRecord.id);
            if (existingIndex >= 0) {
              const updated = [...currentChats];
              updated[existingIndex] = updatedConversation;
              // Reordenar: mover para o topo se tiver nova mensagem ou não lida
              if (updatedConversation.unreadCount > 0 || updatedConversation.lastMessageTime) {
                updated.splice(existingIndex, 1);
                updated.unshift(updatedConversation);
              }
              return updated;
            } else {
              // Se não existe, adicionar no início
              return [updatedConversation, ...currentChats];
            }
          }
        }

        return currentChats;
      });
    };

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    const channel = supabase
      .channel(`live-conversations-realtime-${instance || 'all'}`)
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: REALTIME_TABLES.CHAT_CONVERSATIONS,
          filter: companyId ? `hub_company_id=eq.${companyId}` : undefined
        },
        (payload) => {
          updateConversation({
            eventType: payload.eventType,
            new: payload.new,
            old: payload.old
          });
        }
      )
      .subscribe((status) => {
        debug.realtime('Realtime subscription status:', status);
        if (status === 'CHANNEL_ERROR') {
          debug.realtime('❌ Erro na subscrição realtime');
          setError('Erro na subscrição realtime');
        } else if (status === 'SUBSCRIBED') {
          debug.realtime('✅ Subscrição realtime ativa para conversas');
        }
      });
    channelRef.current = channel;

    return () => {
      isMounted = false;
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    };
  }, [instance, companyId]);

  const value = useMemo(() => ({ chats, loading, error }), [chats, loading, error]);
  return value;
}



