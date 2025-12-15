import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { ConversationListItem } from '../types';
import { debug } from '@/core/modules/debug-control';

interface RowAny { [key: string]: unknown }

export function useLiveConversations(instance: string) {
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
            .from('mod_comercial_atendimento_chat_conversations')
            .select('*');
          
          // Aplicar filtro por instância apenas se especificada e não vazia
          if (instance && instance.trim() !== '') {
            query = query.eq('wa_instance_name', instance);
          }
          
          // Aplicar paginação
          const from = page * pageSize;
          const to = (page + 1) * pageSize - 1;
          
          const { data, error } = await query
            // Ordenação inteligente: priorizar conversas com mensagens não lidas
            .order('conv_unread_count', { ascending: false, nullsFirst: false })
            // Depois por prioridade (maior primeiro)
            .order('conv_priority', { ascending: false, nullsFirst: false })
            // Depois por última mensagem (mais recente primeiro)
            .order('conv_last_message_at', { ascending: false, nullsFirst: false })
            // Empate/fallback: atividade mais recente
            .order('wa_last_activity_at', { ascending: false, nullsFirst: false })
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
            id: r.id?.slice(-6),
            jid: r.wa_remote_jid?.slice(-10),
            instance: r.wa_instance_name
          }))
        });

        const mapped: ConversationListItem[] = uniqueData.map((r) => {
          const lastAt = r.conv_last_message_at
            ? new Date(r.conv_last_message_at)
            : (r.wa_last_activity_at ? new Date(r.wa_last_activity_at) : undefined);
          // Garantir que remoteJid não seja string vazia (usar undefined se vazio)
          const remoteJid = (r.wa_remote_jid && String(r.wa_remote_jid).trim() !== '') 
            ? String(r.wa_remote_jid) 
            : '';
          const clientName: string | undefined = r.client_name && String(r.client_name).trim() !== '' ? r.client_name : undefined;
          const waPushName: string | undefined = r.wa_push_name && String(r.wa_push_name).trim() !== '' ? r.wa_push_name : undefined;
          const profilePic = r.wa_profile_pic_url || r.avatar_url || null;
          const isGroup = r.wa_is_group ? true : false;
          const participantCount = r.wa_participant_count ?? null;
          const remoteUnread = r.wa_unread_count ?? null;
          // Sem JOIN, não temos assigned_to_profile - será buscado depois se necessário
          const assignedToName = undefined;
          return {
            id: r.id, // ✅ ID ÚNICO da base de dados (chave principal)
            remoteJid,
            lid: r.wa_remote_lid || undefined,
            // Ordem de exibição: client_name → wa_push_name → wa_remote_jid
            name: clientName || waPushName || remoteJid,
            pushName: r.wa_push_name || undefined,
            unreadCount: (r.conv_unread_count ?? remoteUnread ?? 0) as number,
            lastMessage: r.conv_last_message || undefined,
            lastMessageTime: lastAt,
            isGroup,
            participantCount: participantCount ?? undefined,
            // lastMessageType: omitido para evitar conflito de tipos
            profilePicUrl: profilePic || undefined,
            // Novos campos para facilitar badges de vendedor/tags (direto da base)
            assignedTo: r.conv_assigned_to ?? undefined,
            assignedToName,
            tags: r.conv_tags ?? undefined,
            // Categorias/estado para filtros
            conversationCategory: r.conv_category || undefined,
            status: r.conv_status || undefined,
            // Campo da instância para filtro
            instanceName: r.wa_instance_name || undefined,
          };
        });

        if (isMounted) setChats(mapped);
      } catch (e: unknown) {
        if (isMounted) {
          setError(e?.msg_content || 'Erro ao carregar conversas');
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
      
      const { eventType, new: newRecord, old: oldRecord } = payload;
      debug.realtime('📡 Realtime update mod_comercial_atendimento_chat_conversations:', {
        eventType,
        id: newRecord?.id || oldRecord?.id,
        instance: newRecord?.wa_instance_name || oldRecord?.wa_instance_name
      });

      // Verificar se a conversa pertence à instância atual (ou se não há filtro)
      const recordInstance = newRecord?.wa_instance_name || oldRecord?.wa_instance_name;
      if (instance && instance.trim() !== '' && recordInstance !== instance) {
        debug.realtime('⏭️ Conversa de outra instância, ignorando');
        return;
      }

      setChats((currentChats) => {
        if (eventType === 'DELETE') {
          // Remover conversa
          return currentChats.filter(chat => chat.id !== oldRecord?.id);
        }

        if (eventType === 'INSERT' || eventType === 'UPDATE') {
          // Mapear o novo registro para ConversationListItem
          const lastAt = newRecord.conv_last_message_at
            ? new Date(newRecord.conv_last_message_at)
            : (newRecord.wa_last_activity_at ? new Date(newRecord.wa_last_activity_at) : undefined);
          // Garantir que remoteJid não seja string vazia
          const remoteJid = (newRecord.wa_remote_jid && String(newRecord.wa_remote_jid).trim() !== '') 
            ? String(newRecord.wa_remote_jid) 
            : '';
          const clientName: string | undefined = newRecord.client_name && String(newRecord.client_name).trim() !== '' ? newRecord.client_name : undefined;
          const waPushName: string | undefined = newRecord.wa_push_name && String(newRecord.wa_push_name).trim() !== '' ? newRecord.wa_push_name : undefined;
          const profilePic = newRecord.wa_profile_pic_url || newRecord.avatar_url || null;
          const isGroup = newRecord.wa_is_group ? true : false;
          const participantCount = newRecord.wa_participant_count ?? null;
          const remoteUnread = newRecord.wa_unread_count ?? null;

          const updatedConversation: ConversationListItem = {
            id: newRecord.id,
            remoteJid,
            lid: newRecord.wa_remote_lid || undefined,
            name: clientName || waPushName || remoteJid,
            pushName: newRecord.wa_push_name || undefined,
            unreadCount: (newRecord.conv_unread_count ?? remoteUnread ?? 0) as number,
            lastMessage: newRecord.conv_last_message || undefined,
            lastMessageTime: lastAt,
            isGroup,
            participantCount: participantCount ?? undefined,
            profilePicUrl: profilePic || undefined,
            assignedTo: newRecord.conv_assigned_to ?? undefined,
            assignedToName: undefined,
            tags: newRecord.conv_tags ?? undefined,
            conversationCategory: newRecord.conv_category || undefined,
            status: newRecord.conv_status || undefined,
            instanceName: newRecord.wa_instance_name || undefined,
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
          table: 'mod_comercial_atendimento_chat_conversations' 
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
  }, [instance]);

  const value = useMemo(() => ({ chats, loading, error }), [chats, loading, error]);
  return value;
}



