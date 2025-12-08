import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { ConversationListItem } from '../types';
import { debug } from '@/core/modules/debug-control';

interface RowAny { [key: string]: any }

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
        // Buscar conversas sem JOIN para evitar duplicações
        let query = (supabase as any)
          .from('mod_comercial_atendimento_chat_conversations')
          .select('*')
          // ✅ CORREÇÃO: Remover filtro restritivo - mostrar TODAS as conversas
          // .not('last_message', 'is', null)
          // .neq('last_message', '');
        
        // Aplicar filtro por instância apenas se especificada e não vazia
        if (instance && instance.trim() !== '') {
          query = query.eq('wa_instance_name', instance);
        }
        
        const { data, error } = await query
          // Ordenação inteligente: priorizar conversas com mensagens não lidas
          .order('conv_unread_count', { ascending: false, nullsFirst: false })
          // Depois por prioridade (maior primeiro)
          .order('conv_priority', { ascending: false, nullsFirst: false })
          // Depois por última mensagem (mais recente primeiro)
          .order('conv_last_message_at', { ascending: false, nullsFirst: false })
          // Empate/fallback: atividade mais recente
          .order('wa_last_activity_at', { ascending: false, nullsFirst: false });

        if (error) throw error;

        // Filtrar duplicatas por ID antes de mapear
        const uniqueData = (data as unknown as RowAny[]).filter((item, index, arr) => 
          arr.findIndex(other => other.id === item.id) === index
        );

        // Debug: verificar instâncias das conversas
        debug.liveConversations('Conversas carregadas com instâncias:', {
          total: uniqueData.length,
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
          const remoteJid = r.wa_remote_jid || '';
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
      } catch (e: any) {
        if (isMounted) {
          setError(e?.msg_content || 'Erro ao carregar conversas');
          setChats([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchRows();

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    const channel = supabase
      .channel('live-conversations-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_conversations' },
        (payload) => {
          debug.realtime('📡 Realtime update chat_conversations:', payload);
          fetchRows();
        }
      )
      .subscribe((status) => {
        debug.realtime('Realtime subscription status:', status);
        if (status === 'CHANNEL_ERROR') {
          debug.realtime('❌ Erro na subscrição realtime');
          setError('Erro na subscrição realtime');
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



