import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

/**
 * Hook para sincronizar negócios tagados pelos vendedores 
 * com os funis corporativos corretos
 */
export const useNegocioStageSync = () => {
  const { toast } = useToast();

  // Função para normalizar nomes de stages
  const normalizeStage = (stageName: string): string => {
    return stageName
      ?.trim()
      ?.toLowerCase()
      ?.normalize("NFD")
      ?.replace(/[\u0300-\u036f]/g, "")
      ?.replace(/[^a-z0-9\s]/g, "")
      ?.replace(/\s+/g, " ");
  };

  // Função para encontrar stage mais próxima
  const findBestStageMatch = (inputStage: string, availableStages: any[]): string | null => {
    const normalized = normalizeStage(inputStage);
    
    // 1. Busca exata
    let match = availableStages.find(stage => 
      normalizeStage(stage.name) === normalized
    );
    
    if (match) return match.name;

    // 2. Busca por inclusão (stage contém o input ou vice-versa)
    match = availableStages.find(stage => {
      const stageNormalized = normalizeStage(stage.name);
      return stageNormalized.includes(normalized) || normalized.includes(stageNormalized);
    });
    
    if (match) return match.name;

    // 3. Mapeamentos específicos conhecidos
    const stageMapping: Record<string, string[]> = {
      'lead': ['lead', 'novo lead', 'prospect', 'contato inicial'],
      'atendimento': ['atendimento', 'qualificado', 'em contato', 'conversando'],
      'proposta': ['proposta', 'orçamento', 'apresentação'],
      'negociação': ['negociacao', 'negociação', 'followup', 'follow up'],
      'aprovação': ['aprovacao', 'aprovação', 'analise', 'análise'],
      'ganho': ['ganho', 'fechado', 'venda', 'cliente fechado', 'vendido'],
      'perdido': ['perdido', 'cancelado', 'desistiu']
    };

    for (const [baseStage, variations] of Object.entries(stageMapping)) {
      if (variations.some(variation => normalizeStage(variation) === normalized)) {
        // Procurar stage que contenha o baseStage
        match = availableStages.find(stage => 
          normalizeStage(stage.name).includes(baseStage)
        );
        if (match) return match.name;
      }
    }

    return null;
  };

  return useMutation({
    mutationFn: async ({ negocioId, targetStage, funnelId }: { 
      negocioId: string; 
      targetStage: string; 
      funnelId?: string;
    }) => {
      console.log('🔄 Sincronizando negócio:', { negocioId, targetStage, funnelId });

      // 1. Buscar negócio atual
      const { data: negocio, error: negocioError } = await supabase
        .from('mod_comercial_crm_negocios')
        .select('*')
        .eq('id', negocioId)
        .single();

      if (negocioError) throw negocioError;

      // 2. Se funnelId não fornecido, buscar funil corporativo ativo
      let targetFunnelId = funnelId;
      if (!targetFunnelId) {
        const { data: corporateFunnels } = await supabase
          .from('mod_comercial_crm_funnels')
          .select('id, name')
          .eq('type', 'corporate')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(1);

        if (corporateFunnels && corporateFunnels.length > 0) {
          targetFunnelId = corporateFunnels[0].id;
          console.log('🏢 Usando funil corporativo:', corporateFunnels[0].name);
        }
      }

      if (!targetFunnelId) {
        throw new Error('Nenhum funil corporativo encontrado');
      }

      // 3. Buscar stages do funil alvo
      const { data: stages, error: stagesError } = await supabase
        .from('funnel_stages')
        .select('id, name, position')
        .eq('funnel_id', targetFunnelId)
        .eq('is_active', true)
        .order('position', { ascending: true });

      if (stagesError) throw stagesError;

      // 4. Encontrar stage mais adequada
      const bestStageMatch = findBestStageMatch(targetStage, stages || []);
      const finalStage = bestStageMatch || stages?.[0]?.name || 'LEAD';

      console.log('🎯 Stage mapeada:', { original: targetStage, mapped: finalStage });

      // 5. Atualizar negócio
      const { data: updatedNegocio, error: updateError } = await supabase
        .from('mod_comercial_crm_negocios')
        .update({
          stage: finalStage,
          funnel_id: targetFunnelId,
          updated_at: new Date().toISOString()
        })
        .eq('id', negocioId)
        .select()
        .single();

      if (updateError) throw updateError;

      // 6. Log da ação
      await supabase.from('activity_log').insert({
        deal_id: negocioId,
        activity_type: 'stage_sync',
        title: 'Stage Sincronizada',
        description: `Stage atualizada de "${negocio.stage}" para "${finalStage}" via sync automático`,
        created_by: negocio.created_by,
        metadata: {
          original_stage: negocio.stage,
          new_stage: finalStage,
          target_input: targetStage,
          funnel_id: targetFunnelId,
          sync_type: 'auto'
        }
      });

      return {
        negocio: updatedNegocio,
        oldStage: negocio.stage,
        newStage: finalStage,
        funnelId: targetFunnelId
      };
    },
    onSuccess: (result) => {
      toast({
        title: "Negócio sincronizado!",
        description: `Stage atualizada para "${result.newStage}"`,
      });
    },
    onError: (error: any) => {
      console.error('❌ Erro na sincronização:', error);
      toast({
        title: "Erro na sincronização",
        description: error.message,
        variant: "destructive",
      });
    }
  });
};