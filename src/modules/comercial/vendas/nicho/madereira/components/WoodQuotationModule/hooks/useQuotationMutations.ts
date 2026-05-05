/**
 * useQuotationMutations
 * Hook for managing all mutations (updates, deletes, sends to CRM, etc.)
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from '@/core/ui/hooks/useToast';
import { useSales } from '@/modules/comercial/vendas/nicho/madereira/hooks/useSales';
import { SalesRepository } from '@/modules/comercial/vendas/shared/repositories/SalesRepository';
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

      // 1. Idempotency Check
      const { data: existingQuote } = await supabase
        .from(TABLES.PROPOSALS)
        .select('order_number, status')
        .eq('id', quoteId)
        .single();

      if (existingQuote?.order_number || existingQuote?.status === 'won') {
        // Find existing production order
        const { data: existingProd } = await supabase
          .from(TABLES.PRODUCTION_ORDERS)
          .select('id')
          .eq('origin_id', quoteId)
          .maybeSingle();
        
        return { 
          orderNumber: existingQuote.order_number || 'EXISTENTE', 
          orderId: existingProd?.id,
          alreadyExists: true 
        };
      }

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

      // 2. Transação de Aprovação (Simulada via sequência, idealmente RPC única se complexidade aumentar)
      // No futuro, centralizar aprovação + pedido + financeiro em RPC única.
      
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

      // 3. Generate single production order via DB function v2 (1 OS por orçamento)
      const { data: orderId, error: rpcError } = await supabase.rpc(
        'generate_production_order_v2_from_quote',
        { p_quote_id: quoteId }
      );

      if (rpcError) {
        console.warn('RPC v2 error:', rpcError);
        throw new Error('Pedido criado, mas erro ao gerar ordem de serviço: ' + rpcError.message);
      }

      // 4. Create Financial Entry (Pendente para conciliação)
      // Buscamos dados do cliente e total para o financeiro
      const { data: qData } = await supabase.from(TABLES.PROPOSALS).select('customer_id, amount_net, hub_company_id').eq('id', quoteId).single();
      
      if (qData) {
        await supabase.from('vw_mod_finance_transactions' as any).insert({
          hub_company_id: qData.hub_company_id,
          customer_supplier_id: qData.customer_id,
          amount: qData.amount_net,
          type: 'receita',
          status: 'pendente',
          source_ref: quoteId,
          description: `Venda Móveis - Pedido ${orderNumber}`,
          date: new Date().toISOString().split('T')[0]
        });
      }

      return { orderNumber, orderId: orderId as string, alreadyExists: false };
    },
    onSuccess: ({ orderNumber, orderId, alreadyExists }) => {
      if (alreadyExists) {
        toast({ title: 'Orçamento já convertido', description: `Este orçamento já possui o pedido ${orderNumber}.` });
      } else {
        toast({
          title: `Pedido ${orderNumber} Criado!`,
          description: `Ordem de serviço e financeiro pendente gerados.`,
          duration: 8000
        });
      }
      // Sinaliza para o módulo abrir o ConvertToOrderDialog
      onSuccess?.();
      window.dispatchEvent(new CustomEvent('production-order-created', { detail: { orderId } }));
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro ao converter em pedido',
        description: (error as Error).message,
        variant: 'destructive'
      });
    }
  });

  // Create quotation (UI nova - persiste em mod_comercial_orcamentos_propostas + itens)
  const createQuoteMutation = useMutation({
    mutationFn: async (input: Partial<QuoteWithDetails> & { items?: unknown[] }) => {
      if (!userCompany) throw new Error('Empresa não identificada');
      if (!input.customer_id) {
        throw new Error('Selecione um cliente cadastrado antes de salvar o orçamento.');
      }

      const total = Number(input.total ?? 0);
      const providedItems = Array.isArray(input.items) ? input.items : [];

      // Garantir pelo menos 1 item gravado em mod_crm_quote_items para o orçamento
      // (regra do go-live: orçamento criado pela UI deve ter pelo menos 1 item).
      const items =
        providedItems.length > 0
          ? providedItems
          : [
              {
                product_name: input.customer_name
                  ? `Item de orçamento - ${input.customer_name}`
                  : 'Item de orçamento',
                product_code: 'GENERICO',
                quantity: 1,
                unit_price: total,
                total_price: total,
                unit: 'UN',
                description: input.notes || 'Item gerado automaticamente pela UI nova',
              },
            ];

      const created = await SalesRepository.create(
        {
          customer_id: input.customer_id || undefined,
          customer_name: input.customer_name,
          status: input.status || 'draft',
          total,
          discount_amount: 0,
          notes: input.notes,
          payment_terms: input.payment_terms,
          quote_type: 'furniture',
          // @ts-expect-error - SupabaseSalesFallback aceita 'items' no payload
          items,
        },
        userCompany
      );

      console.log('[useQuotationMutations] ✅ Orçamento criado via UI nova:', {
        id: created.id,
        number: created.number,
        hub_company_id: userCompany,
        items_count: items.length,
      });

      return created;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast({
        title: 'Orçamento criado',
        description: `Orçamento ${created.number} criado com sucesso.`,
      });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      console.error('[useQuotationMutations] ❌ Erro ao criar orçamento:', error);
      toast({
        title: 'Erro ao criar orçamento',
        description: (error as Error).message || 'Falha desconhecida',
        variant: 'destructive',
      });
    },
  });

  return {
    createQuoteMutation,
    updateStatusMutation,
    sendToCRMMutation,
    deleteQuoteMutation,
    hardDeleteMutation,
    bulkDeleteMutation,
    convertToOrderMutation,
    deleteMutation // From useSales hook
  };
};
