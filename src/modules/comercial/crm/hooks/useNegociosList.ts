
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Negocio } from '../types';
import { NegociosService } from '../services/negociosService';

export const useNegociosList = (funnelId?: string) => {
  const queryClient = useQueryClient();

  const queryFn = async (): Promise<Negocio[]> => {
    try {
      console.log('🔍 useNegociosList: Buscando negócios para funil:', funnelId);
      const result = await NegociosService.findByFunnel(funnelId || '');
      console.log('✅ useNegociosList: Negócios encontrados:', result.length);
      return result || [];
    } catch (error) {
      console.error('❌ useNegociosList: Erro ao buscar negócios:', error);
      // Retornar array vazio em caso de erro para não quebrar a interface
      return [];
    }
  };

  const query = useQuery({
    queryKey: ['negocios', funnelId],
    queryFn,
    enabled: !!funnelId && funnelId !== 'all',
    staleTime: 1000 * 60 * 5, // 5 minutos
    refetchOnWindowFocus: false,
    retry: 1, // Tentar apenas uma vez em caso de erro
  });

  // Real-time subscriptions simplificado
  useEffect(() => {
    if (!funnelId || funnelId === 'all') return;

    console.log('🔔 useNegociosList: Configurando real-time para funil:', funnelId);

    // Canal para tabela negocios
    const negociosChannel = supabase
      .channel(`negocios-${funnelId}`)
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
          queryClient.invalidateQueries({ queryKey: ['negocios', funnelId] });
        }
      )
      .subscribe();

    // Canal para tabela dados_proposta_cliente (apenas para VENDAS ADM)
    let propostasChannel: any = null;
    if (funnelId === '4086e01a-3316-414e-8cf7-491695e8fa9f') { // VENDAS ADM
      propostasChannel = supabase
        .channel(`propostas-${funnelId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'dados_proposta_cliente',
          },
          (payload) => {
            console.log('🔔 useNegociosList: Mudança detectada na tabela dados_proposta_cliente:', payload);
            queryClient.invalidateQueries({ queryKey: ['negocios', funnelId] });
          }
        )
        .subscribe();
    }

    return () => {
      console.log('🔕 useNegociosList: Desconectando canais real-time');
      supabase.removeChannel(negociosChannel);
      if (propostasChannel) {
        supabase.removeChannel(propostasChannel);
      }
    };
  }, [funnelId, queryClient]);

  return {
    negocios: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    isSuccess: query.isSuccess,
    isError: query.isError,
  };
};


