import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { debug } from '@/core/modules/debug-control';

/**
 * Hook para escutar atualizações em tempo real de orçamentos
 * Atualiza automaticamente a lista quando há mudanças no banco
 */
export const useQuotationRealtime = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!companyId) return;

    debug.realtime('🔄 [Quotation] Configurando realtime para orçamentos...', { companyId });

    // Canal para mudanças em orçamentos
    const quotationChannel = supabase
      .channel(`quotations-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*', // INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'commercial_quotations',
          filter: `hub_company_id=eq.${companyId}`
        },
        (payload) => {
          debug.realtime('📋 [Quotation] Mudança detectada:', {
            event: payload.eventType,
            quotationId: (payload.new as any)?.id || (payload.old as any)?.id,
          });

          // Invalidar query de orçamentos para recarregar
          queryClient.invalidateQueries({ queryKey: ['quotations', companyId] });
        }
      )
      .subscribe((status) => {
        debug.realtime('📡 [Quotation] Status do canal:', status);
      });

    // Canal para mudanças em itens de orçamentos
    const itemsChannel = supabase
      .channel(`quotation-items-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'commercial_quotations_items',
        },
        (payload) => {
          debug.realtime('📦 [Quotation Items] Mudança detectada:', {
            event: payload.eventType,
            itemId: (payload.new as any)?.id || (payload.old as any)?.id,
          });

          // Invalidar query de orçamentos (os itens fazem parte da query)
          queryClient.invalidateQueries({ queryKey: ['quotations', companyId] });
        }
      )
      .subscribe((status) => {
        debug.realtime('📡 [Quotation Items] Status do canal:', status);
      });

    return () => {
      debug.realtime('🔌 [Quotation] Desconectando realtime...');
      supabase.removeChannel(quotationChannel);
      supabase.removeChannel(itemsChannel);
    };
  }, [companyId, queryClient]);
};
