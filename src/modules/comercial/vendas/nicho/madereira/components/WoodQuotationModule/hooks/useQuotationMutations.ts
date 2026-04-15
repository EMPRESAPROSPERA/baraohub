/**
 * useQuotationMutations
 * Hook for managing all mutations (updates, deletes, sends to CRM, etc.)
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from '@/core/ui/hooks/useToast';
import { useSales } from '@/modules/comercial/vendas/nicho/madereira/hooks/useSales';
import type { QuoteWithDetails } from '../types/quotation.types';

interface UseQuotationMutationsProps {
  userCompany: string | null;
  quotes: QuoteWithDetails[];
  onSuccess?: () => void;
}

export const useQuotationMutations = ({
  userCompany,
  quotes,
  onSuccess
}: UseQuotationMutationsProps) => {
  const queryClient = useQueryClient();
  const { useDeleteSale } = useSales(userCompany);
  const deleteMutation = useDeleteSale();

  // Update quotation status
  const updateStatusMutation = useMutation({
    mutationFn: async ({ quoteId, status }: { quoteId: string; status: string }) => {
      const { error } = await supabase
        .from(TABLES.PROPOSALS)
        .update({ status })
        .eq('id', quoteId);

      if (error) throw error;
      return { quoteId, status };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      toast({
        title: 'Sucesso',
        description: 'Status do orçamento atualizado'
      });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro',
        description: (error as Error).message || 'Erro ao atualizar status',
        variant: 'destructive'
      });
    }
  });

  // Send quotation to CRM
  const sendToCRMMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const quote = quotes.find(q => q.id === quoteId);
      if (!quote) throw new Error('Orçamento não encontrado');

      const { error } = await supabase
        .from(TABLES.PROPOSALS)
        .update({ status: 'sent', sent_at: new Date().toISOString() })
        .eq('id', quoteId);

      if (error) throw error;
      return quoteId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      toast({
        title: 'Enviado',
        description: 'Orçamento enviado para CRM com sucesso'
      });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro',
        description: (error as Error).message || 'Erro ao enviar para CRM',
        variant: 'destructive'
      });
    }
  });

  // Delete quotation (soft delete via status)
  const deleteQuoteMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const { error } = await supabase
        .from(TABLES.PROPOSALS)
        .update({ status: 'deleted', deleted_at: new Date().toISOString() })
        .eq('id', quoteId);

      if (error) throw error;
      return quoteId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      toast({
        title: 'Deletado',
        description: 'Orçamento removido com sucesso'
      });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro',
        description: (error as Error).message || 'Erro ao deletar orçamento',
        variant: 'destructive'
      });
    }
  });

  // Hard delete quotation
  const hardDeleteMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const { error } = await supabase
        .from(TABLES.PROPOSALS)
        .delete()
        .eq('id', quoteId);

      if (error) throw error;
      return quoteId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      toast({
        title: 'Deletado permanentemente',
        description: 'Orçamento removido permanentemente'
      });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro',
        description: (error as Error).message || 'Erro ao deletar permanentemente',
        variant: 'destructive'
      });
    }
  });

  // Bulk delete quotations
  const bulkDeleteMutation = useMutation({
    mutationFn: async (quoteIds: string[]) => {
      const { error } = await supabase
        .from(TABLES.PROPOSALS)
        .delete()
        .in('id', quoteIds);

      if (error) throw error;
      return quoteIds;
    },
    onSuccess: (quoteIds) => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      toast({
        title: 'Sucesso',
        description: `${quoteIds.length} orçamentos removidos`
      });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro',
        description: (error as Error).message || 'Erro ao deletar orçamentos',
        variant: 'destructive'
      });
    }
  });

  // Convert approved quotation to order + generate production orders
  const convertToOrderMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      if (!userCompany) throw new Error('Empresa não identificada');

      const year = new Date().getFullYear();
      const seq = quoteId.slice(0, 4).toUpperCase();
      const orderNumber = `PED-${year}-${seq}`;

      // Update quote status and set order_number
      const { error: updateError } = await supabase
        .from(TABLES.PROPOSALS)
        .update({
          status: 'won',
          order_number: orderNumber,
          converted_at: new Date().toISOString()
        })
        .eq('id', quoteId);

      if (updateError) throw updateError;

      // Generate production orders via DB function
      const { data: osCount, error: rpcError } = await supabase.rpc(
        'generate_production_orders_from_quote',
        { p_quote_id: quoteId }
      );

      if (rpcError) {
        console.warn('RPC error generating production orders:', rpcError);
        throw new Error('Pedido criado, mas erro ao gerar ordens de serviço: ' + rpcError.message);
      }

      return { orderNumber, osCount: osCount || 0 };
    },
    onSuccess: ({ orderNumber, osCount }) => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['production-orders', userCompany] });
      toast({
        title: `Pedido ${orderNumber} Criado!`,
        description: `${osCount} ordem(ns) de serviço gerada(s) para produção.`,
        duration: 8000
      });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro ao converter em pedido',
        description: (error as Error).message,
        variant: 'destructive'
      });
    }
  });

  return {
    updateStatusMutation,
    sendToCRMMutation,
    deleteQuoteMutation,
    hardDeleteMutation,
    bulkDeleteMutation,
    convertToOrderMutation,
    deleteMutation // From useSales hook
  };
};
