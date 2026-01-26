import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from 'sonner';
import type { TransferConversationParams } from '../types';

export const useTransferConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, currentUserId, clientName, ...params }: TransferConversationParams) => {
      const toUserId = params.newUserId ?? params.toUserId ?? params.targetUserId;
      console.log(`🔄 Transferindo conversa ${conversationId} de ${currentUserId} para ${toUserId}`);
      
      // 1. Buscar dados do usuário de destino para obter o nome
      const { data: toUser, error: userError } = await supabase
        .from('vw_core_profiles')
        .select('first_name, last_name')
        .eq('id', toUserId)
        .single();
        
      if (userError) throw new Error(`Erro ao buscar usuário: ${userError.message}`);
      
      const toUserName = `${toUser?.first_name || ''} ${toUser?.last_name || ''}`.trim();
      
      // 2. Atualizar conversa com nova atribuição e tags
      const { data, error } = await supabase
        .from(TABLES.CHAT_CONVERSATIONS)
        .update({ 
          assigned_to: toUserId,
          status: 'assigned',
          tags: [toUserName], // Substituir tags pela nova atribuição
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)
        .eq('hub_company_id', params.companyId) // Adicionado para segurança multi-tenant
        .select();

      if (error) {
        console.error('❌ Erro ao transferir conversa:', error);
        throw new Error(`Erro ao transferir: ${error.message}`);
      }

      // 3. Log da transferência
      await supabase
        .from(TABLES.CONVERSATION_LOGS)
        .insert({
          conversation_id: conversationId,
          action: 'transferred',
          user_id: currentUserId, // Quem fez a transferência
          details: `Conversa transferida para ${toUserName} (${toUserId})`,
          created_at: new Date().toISOString()
        });

      console.log('✅ Conversa transferida com sucesso:', data);
      return { success: true, toUserName, data };
    },
    onSuccess: (result, variables) => {
      console.log('🎉 Conversa transferida com sucesso:', variables);
      
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['queue-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['crm-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['pos-venda-conversations'] });
      
      toast.success(`Conversa de ${variables.clientName} transferida para ${result.toUserName} com sucesso!`);
    },
    onError: (error) => {
      console.error('❌ Erro ao transferir conversa:', error);
      toast.error('Erro ao transferir conversa');
    },
  });
};

