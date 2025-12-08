/**
 * Hook para ações de conversas - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { ConversationService } from '../services/conversationService';

export const useCloseConversation = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const success = await ConversationService.closeConversation(conversationId, 'Fechada pelo atendente');

      if (!success) {
        throw new Error('Erro ao fechar conversa');
      }

      return { conversationId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversations-grouped'] });
      toast({
        title: 'Sucesso',
        description: 'Conversa finalizada com sucesso!',
      });
    },
    onError: (error) => {
      console.error('Erro ao finalizar conversa:', error);
      toast({
        title: 'Erro',
        description: 'Erro ao finalizar conversa',
        variant: 'destructive',
      });
    },
  });
};

export const useViewConversation = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Log da ação de visualização
      await supabase
        .from('conversation_logs')
        .insert({
          conversation_id: conversationId,
          user_id: user.id,
          action: 'viewed',
          details: 'Conversa visualizada em modo espião',
          created_at: new Date().toISOString()
        });

      return { conversationId, userId: user.id };
    },
    onSuccess: () => {
      toast({
        title: 'Sucesso',
        description: 'Visualização ativada',
      });
    },
    onError: (error) => {
      console.error('Erro ao visualizar conversa:', error);
      toast({
        title: 'Erro',
        description: 'Erro ao acessar conversa',
        variant: 'destructive',
      });
    },
  });
};

export const useTransferConversation = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ conversationId, newUserId }: { conversationId: string; newUserId: string }) => {
      const success = await ConversationService.transferConversation(conversationId, newUserId);

      if (!success) {
        throw new Error('Erro ao transferir conversa');
      }

      return { conversationId, newUserId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversations-grouped'] });
      toast({
        title: 'Sucesso',
        description: 'Conversa transferida com sucesso!',
      });
    },
    onError: (error) => {
      console.error('Erro ao transferir conversa:', error);
      toast({
        title: 'Erro',
        description: 'Erro ao transferir conversa',
        variant: 'destructive',
      });
    },
  });
};

