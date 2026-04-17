import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook de realtime do Financeiro — usa Supabase postgres_changes.
 * Substitui o stream SSE antigo (que dependia de NestJS via VITE_API_URL).
 *
 * Assina mudanças em mod_finance_transactions e mod_finance_bank_accounts
 * filtradas por hub_company_id, e invalida as queries do React Query.
 */
export function useFinanceRealtime(companyId: string | undefined, enabled = true) {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!companyId || !enabled) {
      setIsConnected(false);
      return;
    }

    const invalidateAll = () => {
      queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
      queryClient.invalidateQueries({ queryKey: ['cash-entries', companyId] });
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dre-gerencial'] });
      queryClient.invalidateQueries({ queryKey: ['fluxo-caixa-visualizado'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-gerencial'] });
    };

    const invalidateBank = () => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['bank-accounts', companyId] });
    };

    console.log('[useFinanceRealtime] 🔌 Assinando postgres_changes para', companyId);

    const channel = supabase
      .channel(`finance-realtime-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mod_finance_transactions',
          filter: `hub_company_id=eq.${companyId}`,
        },
        (payload) => {
          console.log('[useFinanceRealtime] 💰 transactions:', payload.eventType);
          invalidateAll();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mod_finance_bank_accounts',
          filter: `hub_company_id=eq.${companyId}`,
        },
        (payload) => {
          console.log('[useFinanceRealtime] 🏦 bank_accounts:', payload.eventType);
          invalidateBank();
        }
      )
      .subscribe((status) => {
        console.log('[useFinanceRealtime] status:', status);
        setIsConnected(status === 'SUBSCRIBED');
      });

    channelRef.current = channel;

    return () => {
      console.log('[useFinanceRealtime] 🛑 Desconectando');
      supabase.removeChannel(channel);
      channelRef.current = null;
      setIsConnected(false);
    };
  }, [companyId, enabled, queryClient]);

  return { isConnected };
}
