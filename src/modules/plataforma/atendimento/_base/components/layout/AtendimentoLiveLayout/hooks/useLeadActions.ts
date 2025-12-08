/**
 * Hook privado para ações do lead (assumir, liberar, enviar)
 */
import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { SUPABASE_URL as SUPABASE_URL_CONST, SUPABASE_PUBLISHABLE_KEY as SUPABASE_ANON_KEY_CONST } from '@/integrations/supabase/client';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';

interface LiveSelection {
  instance: string;
  jid?: string;
}

export const useLeadActions = (
  leadConversation: ChatConversation | null,
  liveSelection: LiveSelection | null,
  onRefreshQueue?: () => void,
  refreshSelectedLead?: () => void
) => {
  const [isReleasing, setIsReleasing] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // Handler para quando lead é assumido
  const handleLeadAssigned = useCallback(() => {
    refreshSelectedLead?.();
    onRefreshQueue?.();
  }, [refreshSelectedLead, onRefreshQueue]);

  // Handler para liberar lead
  const handleReleaseLead = useCallback(async () => {
    if (!leadConversation) return;
    
    try {
      setIsReleasing(true);
      console.log('🔓 [useLeadActions] Iniciando liberação do lead:', leadConversation.id);
      
      const { error: convError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({
          assigned_to: null,
          status: 'open',
          tags: [],
          updated_at: new Date().toISOString()
        })
        .eq('id', leadConversation.id);

      if (convError) {
        console.error('❌ [useLeadActions] Erro ao liberar conversa:', convError);
        toast.error('Erro ao liberar conversa');
        return;
      }

      console.log('✅ [useLeadActions] Conversa liberada no banco');
      toast.success('Conversa liberada!');
      
      refreshSelectedLead?.();
      onRefreshQueue?.();
      
    } catch (error) {
      console.error('❌ [useLeadActions] Erro ao liberar:', error);
      toast.error('Erro ao liberar conversa');
    } finally {
      setIsReleasing(false);
    }
  }, [leadConversation, refreshSelectedLead, onRefreshQueue]);

  // Handler após envio de mensagem
  const handleMessageSent = useCallback(() => {
    setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 200);

    // Atualizar metadados no banco via Edge Function
    try {
      const url = (window as any).VITE_SUPABASE_URL || SUPABASE_URL_CONST;
      const key = (window as any).VITE_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY_CONST;
      
      if (liveSelection && url && key) {
        fetch(`${url}/functions/v1/upsert-live-conversation`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${key}`,
          },
          body: JSON.stringify({
            instance: liveSelection.instance,
            jid: liveSelection.jid,
            status: 'assigned'
          })
        }).catch(() => {});
      }
    } catch {}
  }, [liveSelection]);

  return {
    isReleasing,
    endRef,
    handleLeadAssigned,
    handleReleaseLead,
    handleMessageSent,
  };
};


