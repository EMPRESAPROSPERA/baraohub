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
    if (!leadConversation) {
      console.warn('⚠️ [useLeadActions] leadConversation é null/undefined');
      return;
    }
    
    try {
      setIsReleasing(true);
      console.log('🔓 [useLeadActions] Iniciando liberação do lead:', {
        conversationId: leadConversation.id,
        currentAssignedTo: leadConversation.assigned_to,
        currentConvAssignedTo: leadConversation.conv_assigned_to,
        status: leadConversation.status
      });
      
      const { data, error: convError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({
          assigned_to: null,
          status: 'pending', // ✅ Status para conversa na fila (não atribuída)
          tags: [],
          updated_at: new Date().toISOString()
        })
        .eq('id', leadConversation.id)
        .select();

      if (convError) {
        console.error('❌ [useLeadActions] Erro ao liberar conversa:', {
          error: convError,
          code: convError.code,
          message: convError.message,
          details: convError.details,
          hint: convError.hint
        });
        
        // Verificar se é erro de RLS
        if (convError.code === '42501' || convError.message?.includes('permission denied')) {
          toast.error('Sem permissão para liberar esta conversa. Verifique se você é o responsável ou um administrador.');
        } else {
          toast.error(`Erro ao liberar conversa: ${convError.message || 'Erro desconhecido'}`);
        }
        return;
      }

      if (!data || data.length === 0) {
        console.warn('⚠️ [useLeadActions] Nenhuma linha foi atualizada. Possíveis causas: RLS bloqueando ou ID não encontrado.');
        toast.error('Não foi possível liberar a conversa. Verifique suas permissões.');
        return;
      }

      console.log('✅ [useLeadActions] Conversa liberada no banco:', data[0]);
      toast.success('Conversa liberada!');
      
      // Aguardar um pouco antes de atualizar para garantir que o banco processou
      await new Promise(resolve => setTimeout(resolve, 300));
      
      refreshSelectedLead?.();
      onRefreshQueue?.();
      
    } catch (error: any) {
      console.error('❌ [useLeadActions] Erro ao liberar:', {
        error,
        message: error?.message,
        stack: error?.stack
      });
      toast.error(`Erro ao liberar conversa: ${error?.message || 'Erro desconhecido'}`);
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


