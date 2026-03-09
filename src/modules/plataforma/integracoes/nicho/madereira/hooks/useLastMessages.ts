/**
 * Hook para gerenciar últimas mensagens (WhatsApp)
 */

import { useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ContactWithLastMessage {
  id: string;
  jid: string;
  lid: string;
  name?: string;
  phone?: string;
  lastMessage?: {
    timestamp: number;
    date: string;
    messageType: string;
    content?: string;
  };
  hasMessages: boolean;
  error?: string;
}

export interface LastMessageCheckResult {
  success: boolean;
  contacts: ContactWithLastMessage[];
  stats: {
    totalContacts: number;
    checkedContacts: number;
    contactsWithMessages: number;
    contactsWithoutMessages: number;
    errors: number;
    duration?: number;
  };
}

export function useLastMessages() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getContactStats = useCallback(
    async (instance: string) => {
      try {
        setLoading(true);

        let allContacts: unknown[] = [];
        let page = 0;
        const pageSize = 1000;
        let hasMore = true;

        while (hasMore) {
          const { data: contacts, error: fetchError } = await supabase
            .schema('mod_attendance')
            .from('conversations')
            .select(
              'id, wa_remote_jid, wa_display_name, conversation_type, wa_is_group'
            )
            .eq('wa_instance_name', instance)
            .range(page * pageSize, (page + 1) * pageSize - 1)
            .order('created_at', { ascending: false });

          if (fetchError) throw fetchError;

          if (!contacts || contacts.length === 0) {
            hasMore = false;
          } else {
            allContacts = [...allContacts, ...contacts];
            hasMore = contacts.length === pageSize;
            page++;
          }
        }

        const stats = {
          total: allContacts.length,
          individuals: 0,
          groups: 0,
          undefined: 0,
        };

        const categorizedContacts = allContacts.map((contact: unknown) => {
          const isGroup =
            contact.wa_is_group === true ||
            (contact.wa_remote_jid && contact.wa_remote_jid.includes('@g.us')) ||
            contact.conversation_type === 'group';

          if (isGroup) {
            stats.groups++;
          } else if (contact.conversation_type === 'direct') {
            stats.individuals++;
          } else {
            stats.undefined++;
          }

          return {
            id: contact.id,
            wa_remote_jid: contact.wa_remote_jid || '',
            wa_display_name: contact.wa_display_name || '',
            conversation_type: contact.conversation_type || 'undefined',
            wa_is_group: isGroup,
          };
        });

        setError(null);
        return {
          success: true,
          stats,
          contacts: categorizedContacts,
        };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Erro ao buscar estatísticas';
        setError(message);
        console.error('❌ Erro ao buscar estatísticas:', err);
        return {
          success: false,
          stats: { total: 0, individuals: 0, groups: 0, undefined: 0 },
          contacts: [],
        };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return {
    loading,
    error,
    getContactStats,
  };
}
