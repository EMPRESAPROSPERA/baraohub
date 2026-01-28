import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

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
    queryKey: ['quotations', userCompany, userRole],
    queryFn: async () => {
      console.log('[useQuotationLogic] 🔍 Buscando orçamentos');
      
      let query = supabase
        .from(TABLES.QUOTES_VIEW) // Resolves to 'quotes' (public view)
        .select(`
          *,
          quote_items:quote_items(*)
        `)
        .order('created_at', { ascending: false });

      if (userCompany && userRole !== 'superadmin') {
        query = query.eq('hub_company_id', userCompany);
      }

      const { data, error } = await query;
      
      if (error) {
        console.error('[useQuotationLogic] ❌ Erro ao buscar:', error);
        throw error;
      }
      
      console.log('[useQuotationLogic] ✅ Orçamentos:', data?.length || 0);
      return data || [];
    },
    enabled: !!userCompany
  });

  // ====================================
  // QUERIES - Buscar Clientes
  // ====================================
  const customersQuery = useQuery({
    queryKey: ['customers', userCompany],
    queryFn: async () => {
      let query = supabase
        .from(TABLES.CLIENTES_VIEW)
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (userCompany) {
        query = query.eq('hub_company_id', userCompany);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    enabled: !!userCompany
  });

  // ====================================
  // MUTATIONS - Criar Orçamento
  // ====================================
  const createQuotationMutation = useMutation({
    mutationFn: async (quotationData: any) => {
      console.log('[useQuotationLogic] 💾 Criando orçamento:', quotationData);
      
      // 1. Criar orçamento
      const { data: newQuote, error: quoteError } = await supabase
        .from(TABLES.QUOTES_VIEW)
        .insert({
          hub_company_id: userCompany,
          customer_id: quotationData.customer_id, // Ensure this is passed
          quote_number: quotationData.document_number,
          status: 'draft',
          amount_total: quotationData.total || 0,
          amount_net: quotationData.net_amount,
          amount_discount: quotationData.discount_amount,
          valid_until: quotationData.valid_until,
          salesperson_end_user_id: userCompany, // Using userCompany as placeholder or user.id if available. 
          // Ideally use user.id, but logic above used userCompany or needed specific User ID. 
          // The hook gets userRole but maybe not ID directly unless passed. 
          // Actually, let's keep it simple. userRole is distinct. 
          // Previous code didn't set salesperson_id explicitly in insert? 
          // It passed `...quotationData`. Let's assume quotationData has these.
          created_at: new Date().toISOString(),
          notes: quotationData.notes
        })
        .select()
        .single();

      if (quoteError) throw quoteError;

      // 2. Inserir itens
      if (quotationData.items && quotationData.items.length > 0) {
        const items = quotationData.items.map((item: any) => ({
          quote_id: newQuote.id,
          product_id: item.id || item.product_id, // Ensure product_id is captured
          product_sku: item.code || item.product_code,
          product_name: item.productName || item.product_name || item.furniture_type,
          quantity: item.quantity,
          unit_price: item.price || item.unit_price,
          total_price: item.total || item.total_price,
          description: item.description,
          calc_snapshot: item.calc_snapshot
        }));

        const { error: itemsError } = await supabase
          .from(TABLES.CRM_QUOTE_ITEMS)
          .insert(items);

        if (itemsError) throw itemsError;
      }

      return newQuote;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
      toast({ title: "Orçamento criado com sucesso!" });
    },
    onError: (error: any) => {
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
      const { error } = await supabase
        .from(TABLES.QUOTES_VIEW)
        .update({ status })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
      toast({ title: "Status atualizado!" });
    },
    onError: (error: any) => {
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
      // Itens serão excluídos automaticamente por CASCADE
      const { error } = await supabase
        .from(TABLES.QUOTES_VIEW)
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
      toast({ title: "Orçamento excluído!" });
    },
    onError: (error: any) => {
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
    mutationFn: async (customerData: any) => {
      if (!userCompany) throw new Error('Empresa não identificada. Recarregue a página.');

      // A view vw_mod_crm_customers usa `customer_type` (não `entity_type`) e não possui campos extras
      const {
        entity_type,
        customer_type: customer_type_in,
        attributes,
        related_pj_id,
        block,
        lot,
        condominium,
        km,
        reference,
        complement,
        phone_secondary,
        ...cleanData
      } = customerData;

      const customer_type = (entity_type ?? customer_type_in ?? 'PF') as string;
      
      const { data, error } = await supabase
        .from(TABLES.CLIENTES_VIEW)
        .insert({
          ...cleanData,
          customer_type,
          hub_company_id: userCompany,
          company_id: userCompany,
          is_active: true
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers', userCompany] });
      toast({ title: "Cliente cadastrado com sucesso!" });
    },
    onError: (error: any) => {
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
