
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

export interface FurnitureQuote {
  id: string;
  number: string;
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  status: 'draft' | 'sent' | 'approved' | 'rejected' | 'won' | 'lost';
  items: any[];
  quote_items?: any[];
  subtotal: number;
  discount: number;
  total: number;
  total_price: number;
  observations: string;
  notes?: string;
  payment_terms: string;
  valid_until: string;
  created_at: string;
  created_by: string;
  delivery_forecast?: string;
}

export function useFurnitureQuotes() {
  const { data: companyData, isAdmin } = useCompanyScope();
  const userCompany = companyData?.companyId;
  const userRole = companyData?.role;
  const queryClient = useQueryClient();

  // Realtime subscription
  useEffect(() => {
    if (!userCompany) return;

    const channel = supabase
      .channel('public:mod_crm_proposals_furniture')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: TABLES.PROPOSALS || 'vw_mod_crm_proposals',
          filter: `quote_type=eq.furniture`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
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
          queryClient.invalidateQueries({ queryKey: ['quotations', userCompany, userRole] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userCompany, userRole, queryClient]);

  return useQuery({
    queryKey: ['quotations', userCompany, userRole],
    queryFn: async () => {
      console.log('[useFurnitureQuotes] 🔍 Buscando orçamentos de MÓVEIS');

      const query = supabase
        .from(TABLES.PROPOSALS || 'vw_mod_crm_proposals')
        .select('*')
        .eq('quote_type', 'furniture');

      // Sempre filtrar por empresa se estiver no contexto de uma
      if (userCompany) {
        query.eq('hub_company_id', userCompany);
      }

      const { data: quotes, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('[useFurnitureQuotes] ❌ Erro ao buscar orçamentos:', error);
        throw error;
      }

      if (!quotes || quotes.length === 0) return [];

      // Buscar itens
      const quoteIds = quotes.map(q => q.id);
      const { data: items } = await supabase
        .from(TABLES.PROPOSAL_ITEMS || 'vw_mod_crm_quote_items')
        .select('*')
        .in('quote_id', quoteIds);

      // Agrupar itens
      const itemsByQuoteId = new Map();
      (items || []).forEach(item => {
        if (!itemsByQuoteId.has(item.quote_id)) {
          itemsByQuoteId.set(item.quote_id, []);
        }
        itemsByQuoteId.get(item.quote_id).push(item);
      });

      // Buscar clientes (para complementar dados se necessário)
      const customerIds = quotes.map(q => q.customer_id).filter(Boolean);
      let customersMap = new Map();
      if (customerIds.length > 0) {
        const { data: customersData } = await supabase
          .from(TABLES.CLIENTES)
          .select('id, name, phone, email')
          .in('id', customerIds);
        
        if (customersData) {
          customersData.forEach(c => customersMap.set(c.id, c));
        }
      }

      // Combinar dados
      return quotes.map((quote) => {
        const customer = customersMap.get(quote.customer_id);
        return {
          ...quote,
          number: `ORC-${new Date(quote.created_at).getFullYear()}-${quote.id.slice(0, 4).toUpperCase()}`,
          quote_items: itemsByQuoteId.get(quote.id) || [],
          customer_name: customer?.name || quote.customer_name || 'Cliente não identificado',
          customer_phone: customer?.phone || quote.customer_phone || '',
          customer_email: customer?.email || quote.customer_email || '',
          subtotal: quote.total || 0,
          total_price: quote.total || 0,
        };
      }) as FurnitureQuote[];
    },
    enabled: (!!userCompany || isAdmin === true) && companyData !== undefined
  });
}
