/**
 * Exportações dos hooks do CRM
 */

export { useNegociosList } from './useNegociosList';
export { useNegocioMutations, useCreateNegocio, useUpdateNegocio, useDeleteNegocio, useBulkDeleteNegocios } from './useNegocioMutations';
export { useFunnels, useCreateFunnel, useUpdateFunnel, useDeleteFunnel, useFunnelWithStages } from './useFunnels';
export { useFunnelStages, useCreateFunnelStage, useUpdateFunnelStage, useDeleteFunnelStage, useReorderFunnelStages } from './useFunnelStages';
export { useAvailableFunnels } from './useAvailableFunnels';
export { useDealSelection } from './useDealSelection';
export { mapNegociosToStages, useNegocioStageMapping } from './useNegocioStageMapping';
export { useCRMKanban } from './useCRMKanban';

