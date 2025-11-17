/**
 * Hook privado para gerenciar lead conversation
 */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';
import { findConversation } from '../utils/conversationMatchers';

interface LiveSelection {
  instance: string;
  conversationId?: string;
  lid?: string;
  jid?: string;
}

export const useLeadConversation = (
  liveSelection: LiveSelection | null,
  allConversations: ChatConversation[]
) => {
  const [leadFromDb, setLeadFromDb] = useState<ChatConversation | null>(null);

  // Conversa derivada com fallbacks
  const leadConversation = useMemo(() => {
    if (leadFromDb) return leadFromDb;
    if (!liveSelection) return null;
    
    return findConversation(allConversations, liveSelection);
  }, [leadFromDb, liveSelection, allConversations]);

  // Função para refresh manual
  const refreshSelectedLead = useCallback(async () => {
    if (!liveSelection) return;
    
    let query = supabase.from('mod_comercial_atendimento_chat_conversations').select('*');
    
    if (liveSelection.conversationId) {
      query = query.eq('id', liveSelection.conversationId);
    } else if (liveSelection.lid && liveSelection.instance) {
      query = query.eq('wa_remote_lid', liveSelection.lid).eq('wa_instance_name', liveSelection.instance);
    } else if (liveSelection.jid && liveSelection.instance) {
      query = query.eq('wa_remote_jid', liveSelection.jid).eq('wa_instance_name', liveSelection.instance);
    } else {
      return;
    }
    
    const { data } = await query.limit(1).maybeSingle();
    if (data) setLeadFromDb(data as any);
  }, [liveSelection]);

  // Fetch inicial do banco
  useEffect(() => {
    let cancelled = false;
    
    async function fetchLead() {
      if (!liveSelection) {
        setLeadFromDb(null);
        return;
      }
      
      let query = supabase.from('mod_comercial_atendimento_chat_conversations').select('*');
      
      if (liveSelection.conversationId) {
        query = query.eq('id', liveSelection.conversationId);
      } else if (liveSelection.lid && liveSelection.instance) {
        query = query
          .eq('wa_remote_lid', liveSelection.lid)
          .eq('wa_instance_name', liveSelection.instance);
      } else if (liveSelection.jid && liveSelection.instance) {
        query = query
          .eq('wa_remote_jid', liveSelection.jid)
          .eq('wa_instance_name', liveSelection.instance);
      } else {
        setLeadFromDb(null);
        return;
      }
      
      const { data, error } = await query.limit(1).maybeSingle();
      
      if (!cancelled) {
        if (error) {
          setLeadFromDb(null);
        } else {
          setLeadFromDb((data as any) || null);
        }
      }
    }
    
    void fetchLead();
    return () => { cancelled = true; };
  }, [liveSelection?.conversationId, liveSelection?.instance, liveSelection?.lid, liveSelection?.jid]);

  // Realtime subscription
  useEffect(() => {
    if (!leadConversation?.id) return;
    
    const channel = supabase
      .channel(`chat-conv:${leadConversation.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_conversations',
        filter: `id=eq.${leadConversation.id}`
      }, (payload: any) => {
        try {
          const updated = payload?.new || payload?.record;
          if (updated?.id === leadConversation.id) {
            setLeadFromDb(updated as any);
          }
        } catch {}
      })
      .subscribe();

    return () => {
      try { supabase.removeChannel(channel); } catch {}
    };
  }, [leadConversation?.id]);

  return {
    leadConversation,
    refreshSelectedLead,
  };
};




