import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Hook para subscrever a mudanças em tempo real nas tabelas de orçamentos
 * Atualiza automaticamente o cache do react-query quando há mudanças
 */
export function useQuotationRealtime(companyId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!companyId) return;

    // Canal para tabela principal de orçamentos
    const quotationsChannel = supabase
      .channel(`quotations-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mod_comercial_orcamentos_propostas',
          filter: `hub_company_id=eq.${companyId}`
        },
        (payload) => {
          console.log('[Realtime] 🔄 Orçamento atualizado:', payload);
          queryClient.invalidateQueries({ queryKey: ['quotations', companyId] });
          queryClient.invalidateQueries({ queryKey: ['quotations'] });
        }
      )
      .subscribe();

    // Canal para itens de orçamentos  
    const quotationItemsChannel = supabase
      .channel(`quotation-items-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mod_comercial_orcamentos_itens'
        },
        (payload) => {
          console.log('[Realtime] 🔄 Item de orçamento atualizado:', payload);
          queryClient.invalidateQueries({ queryKey: ['quotations', companyId] });
          queryClient.invalidateQueries({ queryKey: ['quotations'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(quotationsChannel);
      supabase.removeChannel(quotationItemsChannel);
    };
  }, [companyId, queryClient]);
}
