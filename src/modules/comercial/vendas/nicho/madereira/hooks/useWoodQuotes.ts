import { useQuery } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { SalesRepository } from "@/modules/comercial/vendas/shared/repositories/SalesRepository";

export function useWoodQuotes(enabled = true, companyIdOverride?: string) {
  const { data: companyData, isAdmin } = useCompanyScope();
  const userCompany = companyIdOverride || companyData?.companyId;
  const userRole = companyData?.role;

  return useQuery({
    queryKey: ["quotes", userCompany, userRole, "wood"],
    queryFn: async () => {
      if (!userCompany) return [];
      
      const response = await SalesRepository.list({
        page: 1,
        pageSize: 100,
        companyId: userCompany,
        type: 'wood'
      });
      
      return response.items || [];
    },
    enabled: enabled && (!!userCompany || isAdmin === true) && companyData !== undefined,
  });
}
