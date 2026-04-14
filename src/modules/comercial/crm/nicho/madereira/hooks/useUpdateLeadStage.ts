/**
 * Hook para atualizar o stage de um lead/deal comercial
 * DESATIVADO: CRM interno não é utilizado no Barão das Madeiras (CRM externo)
 */

export interface UpdateLeadStageParams {
  leadId: string;
  stage: string;
}

export const useUpdateLeadStage = () => {
  return {
    mutate: (_params: UpdateLeadStageParams) => {
      console.warn('[useUpdateLeadStage] ⚠️ CRM interno desativado - use CRM externo');
    },
    mutateAsync: async (_params: UpdateLeadStageParams) => {
      console.warn('[useUpdateLeadStage] ⚠️ CRM interno desativado - use CRM externo');
      return null;
    },
    isPending: false,
    isError: false,
    error: null,
  };
};
