/**
 * Hook para converter leads importados em negócios
 * DESATIVADO: CRM interno não é utilizado no Barão das Madeiras (CRM externo)
 */

export interface ConvertLeadsToNegociosParams {
  leadIds: string[];
  funnelId: string;
  targetStage?: string;
}

export const useConvertLeadsToNegocios = () => {
  return {
    mutate: (_params: ConvertLeadsToNegociosParams) => {
      console.warn('[useConvertLeadsToNegocios] ⚠️ CRM interno desativado');
    },
    mutateAsync: async (_params: ConvertLeadsToNegociosParams) => {
      console.warn('[useConvertLeadsToNegocios] ⚠️ CRM interno desativado');
      return { convertedCount: 0, createdCompanies: 0 };
    },
    isPending: false,
    isError: false,
    error: null,
  };
};

export const useAutoConvertLeadsAfterImport = () => {
  return {
    mutate: (_params: { funnelId: string; targetStage?: string }) => {
      console.warn('[useAutoConvertLeadsAfterImport] ⚠️ CRM interno desativado');
    },
    mutateAsync: async (_params: { funnelId: string; targetStage?: string }) => {
      console.warn('[useAutoConvertLeadsAfterImport] ⚠️ CRM interno desativado');
      return { convertedCount: 0 };
    },
    isPending: false,
    isError: false,
    error: null,
  };
};
