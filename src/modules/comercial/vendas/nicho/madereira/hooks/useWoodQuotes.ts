import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

export interface QuoteWithDetails {
  id: string;
  customer_id?: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  total_price: number;
  total?: number;
  status: string;
  created_at: string;
  valid_until?: string;
  payment_condition?: string;
  payment_terms?: string; // ID or JSON
  quote_items?: any[];
  mod_comercial_orcamentos_itens?: any[];
  payment_method_id?: string;
  notes?: string;
  seller_id?: string;
}

export function useWoodQuotes() {
  const { data: companyData, isAdmin } = useCompanyScope();
  const userCompany = companyData?.companyId;
  const userRole = companyData?.role;
  const queryClient = useQueryClient();

  // Realtime subscription
  useEffect(() => {
    if (!userCompany) return;

    const channel = supabase
      .channel('public:mod_crm_proposals_wood')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: TABLES.PROPOSALS || 'vw_mod_crm_proposals',
          filter: `quote_type=eq.wood`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["quotes", userCompany, userRole] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: TABLES.PROPOSAL_ITEMS || 'vw_mod_crm_quote_items'
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["quotes", userCompany, userRole] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userCompany, userRole, queryClient]);

  return useQuery({
    queryKey: ["quotes", userCompany, userRole],
    queryFn: async () => {
      // Logic copied from WoodQuotationModule.tsx
      console.log('[useWoodQuotes] 🔍 Buscando TODOS os orçamentos de MADEIRAS');
      
      let query = supabase
        .from(TABLES.PROPOSALS || 'vw_mod_crm_proposals')
        .select('*')
        .eq('quote_type', 'wood');
      
      // Sempre filtrar por empresa se estiver no contexto de uma (mesmo superadmin)
      if (userCompany) {
        query = query.eq('hub_company_id', userCompany);
      }
      
      const { data, error } = await query.order("created_at", { ascending: false });
      
      if (error) {
        console.error('[useWoodQuotes] ❌ Erro na query:', error);
        throw error;
      }

      if (data && data.length > 0) {
        const quoteIds = data.map((q: any) => q.id);
        const { data: itemsData } = await supabase
          .from(TABLES.PROPOSAL_ITEMS || 'vw_mod_crm_quote_items')
          .select('*')
          .in('quote_id', quoteIds);
        
        const itemsByQuoteId = new Map();
        (itemsData || []).forEach((item: any) => {
          if (!itemsByQuoteId.has(item.quote_id)) {
            itemsByQuoteId.set(item.quote_id, []);
          }
          itemsByQuoteId.get(item.quote_id).push(item);
        });
        
        // Fetch customers to map names if missing
        const customerIds = [...new Set(data.map((q: any) => q.customer_id).filter(Boolean))];
        const { data: customersData } = await supabase
          .from(TABLES.CLIENTES || 'vw_mod_crm_customers')
          .select('id, name')
          .in('id', customerIds);
        
        const customerMap = new Map(customersData?.map(c => [c.id, c.name]) || []);

        const dataWithItems = (data || []).map((quote: any) => ({
          ...quote,
          customer_name: quote.customer_name || customerMap.get(quote.customer_id) || 'Cliente (Recuperado)',
          total_price: quote.total || 0,
          payment_condition: quote.payment_terms?.description || quote.payment_terms?.name || quote.payment_terms || 'N/A', // Simplified for display
          quote_items: itemsByQuoteId.get(quote.id) || [],
          mod_comercial_orcamentos_itens: (itemsByQuoteId.get(quote.id) || []).map((item: any) => ({
            ...item,
            total_price: item.total_price || (item.quantity * item.unit_price) || 0
          }))
        }));
        
        return dataWithItems as QuoteWithDetails[];
      }
      
      return [] as QuoteWithDetails[];
    },
    enabled: (!!userCompany || isAdmin === true) && companyData !== undefined,
  });
}
