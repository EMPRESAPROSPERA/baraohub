/**
 * Hook para listagem de negócios - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { NegociosService, Negocio } from '../services/negociosService';

export const useNegociosList = (funnelId?: string) => {
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  const queryFn = async (): Promise<Negocio[]> => {
    try {
      console.log('🔍 useNegociosList: Buscando negócios para funil:', funnelId, 'empresa:', companyId);
      const result = await NegociosService.findByFunnel(funnelId || '', companyId);
      console.log('✅ useNegociosList: Negócios encontrados:', result.length);
      return result || [];
    } catch (error) {
      console.error('❌ useNegociosList: Erro ao buscar negócios:', error);
      return [];
    }
  };

  const query = useQuery({
    queryKey: ['negocios', funnelId, companyId],
    queryFn,
    enabled: !!funnelId && funnelId !== 'all' && !!companyId,
    staleTime: 1000 * 60 * 5, // 5 minutos
    refetchOnWindowFocus: false,
    retry: 1,
  });

  // Real-time subscriptions
  useEffect(() => {
    if (!funnelId || funnelId === 'all' || !companyId) return;

    console.log('🔔 useNegociosList: Configurando real-time para funil:', funnelId);

    const negociosChannel = supabase
      .channel(`negocios-${funnelId}-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'negocios',
          filter: `funnel_id=eq.${funnelId}`,
        },
        (payload) => {
          console.log('🔔 useNegociosList: Mudança detectada na tabela negocios:', payload);
          queryClient.invalidateQueries({ queryKey: ['negocios', funnelId, companyId] });
        }
      )
      .subscribe();

    return () => {
      console.log('🔕 useNegociosList: Desconectando canais real-time');
      supabase.removeChannel(negociosChannel);
    };
  }, [funnelId, companyId, queryClient]);

  return {
    negocios: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    isSuccess: query.isSuccess,
    isError: query.isError,
  };
};

