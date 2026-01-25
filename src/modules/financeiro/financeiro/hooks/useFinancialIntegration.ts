import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";

export const useFinancialIntegration = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const approveQuoteWithFinancialIntegration = useMutation({
    mutationFn: async ({
      quoteId,
      amount,
      customerName,
      companyId,
      customerId,
      quoteItems
    }: {
      quoteId: string;
      amount: number;
      customerName: string;
      companyId: string;
      customerId?: string;
      quoteItems?: any[];
    }) => {
      // Create revenue entry
      const { data: cashEntry, error } = await supabase
        .schema('mod_finance')
        .from(TABLES.FINANCIAL_TRANSACTIONS)
        .insert([{
          hub_company_id: companyId, // ✅ CORRIGIDO: Campo obrigatório para RLS
          company_id: companyId, // ✅ Mantido para compatibilidade
          type: 'receita',
          account: 'Vendas',
          amount,
          description: `Receita do orçamento aprovado - ${customerName}`,
          date: new Date().toISOString().split('T')[0],
          status: 'efetivado',
          source_ref: `quote:${quoteId}`,
          customer_supplier_id: customerId
        }])
        .select()
        .single();

      if (error) throw error;

      // Link financial entry to quote
      const { error: updateError } = await supabase
        .schema('mod_crm')
        .from(TABLES.QUOTES_VIEW)
        .update({ financial_entry_id: cashEntry.id })
        .eq('id', quoteId);

      if (updateError) throw updateError;

      return true;
    },
    onSuccess: () => {
      toast({
        title: "Orçamento aprovado",
        description: "O orçamento foi aprovado, receita registrada no financeiro e estoque atualizado.",
      });
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      queryClient.invalidateQueries({ queryKey: ['cash_entries'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao aprovar orçamento",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const createPurchaseWithFinancialIntegration = useMutation({
    mutationFn: async ({
      purchaseOrderId,
      amount,
      supplierName,
      companyId,
      supplierId
    }: {
      purchaseOrderId: string;
      amount: number;
      supplierName: string;
      companyId: string;
      supplierId?: string;
    }) => {
      const { data: cashEntry, error } = await supabase
        .schema('mod_finance')
        .from(TABLES.FINANCIAL_TRANSACTIONS)
        .insert([{
          hub_company_id: companyId, // ✅ CORRIGIDO: Campo obrigatório para RLS
          company_id: companyId, // ✅ Mantido para compatibilidade
          type: 'despesa',
          account: 'Compras',
          amount,
          description: `Despesa de compra - ${supplierName}`,
          date: new Date().toISOString().split('T')[0],
          status: 'pendente',
          source_ref: `CP-${purchaseOrderId}`,
          customer_supplier_id: supplierId
        }])
        .select()
        .single();

      if (error) throw error;

      return cashEntry;
    },
    onSuccess: () => {
      toast({
        title: "Compra registrada",
        description: "A compra foi registrada e a despesa foi lançada no financeiro.",
      });
      queryClient.invalidateQueries({ queryKey: ['purchase_orders'] });
      queryClient.invalidateQueries({ queryKey: ['cash_entries'] });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao registrar compra",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  return {
    approveQuoteWithFinancialIntegration,
    createPurchaseWithFinancialIntegration
  };
};