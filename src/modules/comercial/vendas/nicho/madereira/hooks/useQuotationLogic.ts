import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { SalesRepository } from '../../../shared/repositories/SalesRepository';
import { CustomerRepository } from '../../../shared/repositories/CustomerRepository';

/**
 * Hook compartilhado para lógica de orçamentos (Móveis e Madeiras)
 * Centraliza operações CRUD e queries comuns
 */
export function useQuotationLogic() {
  const queryClient = useQueryClient();
  const { data: companyData, isAdmin } = useCompanyScope();
  const userCompany = companyData?.companyId;
  const userRole = companyData?.role;
  
  // ====================================
  // QUERIES - Buscar Orçamentos
  // ====================================
  const quotationsQuery = useQuery({
    queryKey: ['quotations-logic', userCompany, userRole],
    queryFn: async () => {
      console.log('[useQuotationLogic] 🔍 Buscando orçamentos via API');
      const response = await SalesRepository.list({
        companyId: userCompany,
        pageSize: 100 // Load a fair amount for logical operations
      });
      return response.items;
    },
    enabled: !!userCompany
  });

  // ====================================
  // QUERIES - Buscar Clientes
  // ====================================
  const customersQuery = useQuery({
    queryKey: ['customers', userCompany],
    queryFn: async () => {
      const response = await CustomerRepository.list({
        companyId: userCompany,
        pageSize: 1000 // Get all active customers for selection
      });
      return response.items;
    },
    enabled: !!userCompany
  });

  // ====================================
  // MUTATIONS - Criar Orçamento
  // ====================================
  const createQuotationMutation = useMutation({
    mutationFn: async (quotationData: unknown) => {
      console.log('[useQuotationLogic] 💾 Criando orçamento via API:', quotationData);
      
      const mappedItems = (quotationData.items || []).map((item: unknown) => ({
        product_id: item.id || item.product_id,
        product_sku: item.code || item.product_code,
        product_name: item.productName || item.product_name || item.furniture_type,
        quantity: item.quantity,
        unit_price: item.price || item.unit_price,
        total_price: item.total || item.total_price,
        description: item.description,
        calc_snapshot: item.calc_snapshot
      }));

      return await SalesRepository.create({
        customer_id: quotationData.customer_id,
        status: 'draft',
        total: quotationData.total || 0,
        discount_amount: quotationData.discount_amount,
        valid_until: quotationData.valid_until,
        notes: quotationData.notes,
        quote_items: mappedItems
      }, userCompany);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
      toast({ title: "Orçamento criado com sucesso!" });
    },
    onError: (error: unknown) => {
      console.error('[useQuotationLogic] ❌ Erro ao criar:', error);
      toast({ 
        title: "Erro ao criar orçamento", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  // ====================================
  // MUTATIONS - Atualizar Status
  // ====================================
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await SalesRepository.update(id, { status }, userCompany || undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
      toast({ title: "Status atualizado!" });
    },
    onError: (error: unknown) => {
      toast({ 
        title: "Erro ao atualizar status", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  // ====================================
  // MUTATIONS - Excluir Orçamento
  // ====================================
  const deleteQuotationMutation = useMutation({
    mutationFn: async (id: string) => {
      await SalesRepository.delete(id, userCompany || undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
      toast({ title: "Orçamento excluído!" });
    },
    onError: (error: unknown) => {
      toast({ 
        title: "Erro ao excluir orçamento", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  // ====================================
  // MUTATIONS - Criar Cliente
  // ====================================
  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: unknown) => {
      return await CustomerRepository.create(customerData, userCompany || undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers', userCompany] });
      toast({ title: "Cliente cadastrado com sucesso!" });
    },
    onError: (error: unknown) => {
      toast({ 
        title: "Erro ao cadastrar cliente", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });

  return {
    // Queries
    quotations: quotationsQuery.data || [],
    quotationsLoading: quotationsQuery.isLoading,
    quotationsError: quotationsQuery.error,
    
    customers: customersQuery.data || [],
    customersLoading: customersQuery.isLoading,
    
    // Mutations
    createQuotation: createQuotationMutation.mutateAsync,
    updateStatus: updateStatusMutation.mutateAsync,
    deleteQuotation: deleteQuotationMutation.mutateAsync,
    createCustomer: createCustomerMutation.mutateAsync,
    
    // Company data
    userCompany,
    userRole,
    isAdmin
  };
}
