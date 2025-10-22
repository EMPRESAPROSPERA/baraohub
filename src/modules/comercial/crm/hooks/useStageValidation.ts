
import { useFunnelStages } from '@/modules/comercial/crm/hooks/useFunnelStages';
import { useStageMapping } from '@/modules/comercial/crm/hooks/useStageMapping';

export const useStageValidation = (funnelId?: string) => {
  const { data: stages } = useFunnelStages(funnelId);
  const { mapStageToFunnel } = useStageMapping(funnelId);

  const normalizeStage = (stageName: string): string => {
    if (!stageName) return stages?.[0]?.name || 'LEAD';
    return mapStageToFunnel(stageName);
  };

  const validateStageExists = (stageName: string): boolean => {
    if (!stages || stages.length === 0) return false;
    
    const mappedStage = mapStageToFunnel(stageName);
    return stages.some(stage => stage.name === mappedStage);
  };

  const findValidStage = (stageName: string): string | null => {
    if (!stages || stages.length === 0) return null;
    
    const mappedStage = mapStageToFunnel(stageName);
    const matchingStage = stages.find(stage => stage.name === mappedStage);
    
    return matchingStage?.name || null;
  };

  const getStageOptions = (): string[] => {
    return stages?.map(stage => stage.name) || [];
  };

  const getFallbackStage = (): string => {
    return stages?.[0]?.name || 'LEAD';
  };

  return {
    normalizeStage,
    validateStageExists,
    findValidStage,
    getStageOptions,
    getFallbackStage,
    availableStages: stages || []
  };
};
