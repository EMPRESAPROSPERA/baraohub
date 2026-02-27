/**
 * Hook para mapear negócios aos estágios do Kanban
 * Replicado do mp-consorcio
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Negocio } from '../services/negociosService';

export interface StageMapping {
  stage_id: string;
  stage_name: string;
  negocios_count: number;
}

export interface StageWithNegocios {
  id: string;
  name: string;
  position: number;
  color?: string;
  negocios: Negocio[];
}

/**
 * Função utilitária para mapear negócios aos estágios do Kanban
 */
export const mapNegociosToStages = (
  negocios: Negocio[],
  stages: unknown[],
  funnelId: string
): StageWithNegocios[] => {
  if (!stages || stages.length === 0) return [];

  return stages.map(stage => ({
    id: stage.id,
    name: stage.name,
    position: stage.position,
    color: stage.color,
    negocios: negocios.filter(negocio => negocio.stage === stage.name)
  }));
};

export const useNegocioStageMapping = (funnelId: string) => {
  return useQuery({
    queryKey: ['negocio-stage-mapping', funnelId],
    queryFn: async () => {
      if (!funnelId) return [];

      // Buscar estágios do funil
      const { data: stages, error: stagesError } = await supabase
        .from('vw_mod_crm_funnel_stages')
        .select('id, name')
        .eq('funnel_id', funnelId)
        .order('position');

      if (stagesError) throw stagesError;

      // Para cada estágio, contar negócios
      const mappings: StageMapping[] = await Promise.all(
        (stages || []).map(async (stage) => {
          const { count, error } = await supabase
            .from('negocios')
            .select('id', { count: 'exact', head: true })
            .eq('stage', stage.name)
            .eq('funnel_id', funnelId);

          if (error) {
            console.error(`Erro ao contar negócios para estágio ${stage.name}:`, error);
            return {
              stage_id: stage.id,
              stage_name: stage.name,
              negocios_count: 0,
            };
          }

          return {
            stage_id: stage.id,
            stage_name: stage.name,
            negocios_count: count || 0,
          };
        })
      );

      return mappings;
    },
    enabled: !!funnelId,
  });
};

