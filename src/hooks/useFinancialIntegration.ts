import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from './use-toast';
import { FinancialIntegrationService } from '@lib/services/financial-integration-service';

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
      await FinancialIntegrationService.createRevenueFromQuote(
        quoteId,
        amount,
        customerName,
        companyId,
        customerId
      );

      // Update stock if items provided
      if (quoteItems && quoteItems.length > 0) {
        await FinancialIntegrationService.updateStockFromQuote(quoteItems, companyId);
      }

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
      return await FinancialIntegrationService.createExpenseFromPurchase(
        purchaseOrderId,
        amount,
        supplierName,
        companyId,
        supplierId
      );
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