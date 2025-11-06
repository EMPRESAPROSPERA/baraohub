import { useCompanyScope } from "./useCompanyScope";

/**
 * Hook para obter empresa atual do usuário
 * Reutiliza useCompanyScope para consistência
 */
export const useCurrentCompany = () => {
  const companyScope = useCompanyScope();
  
  return {
    data: companyScope.data ? {
      companyId: companyScope.data.companyId,
      companyCode: companyScope.data.companyCode,
      userId: companyScope.data.userId,
    } : null,
    isLoading: companyScope.isLoading,
  };
};
