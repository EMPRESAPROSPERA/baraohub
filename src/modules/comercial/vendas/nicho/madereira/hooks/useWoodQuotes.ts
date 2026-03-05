import { useQuery } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Quotation, SalesRepository } from "@/modules/comercial/vendas/shared/repositories/SalesRepository";

export function useWoodQuotes() {
  const { data: companyData, isAdmin } = useCompanyScope();
  const userCompany = companyData?.companyId;
  const userRole = companyData?.role;

  return useQuery({
    queryKey: ["quotes", userCompany, userRole],
    queryFn: async () => {
      if (!userCompany) return [];
      
      console.log('[useWoodQuotes] 🔍 Buscando orçamentos via API (type: wood)');
      const response = await SalesRepository.list({
        page: 1,
        pageSize: 100,
        companyId: userCompany,
        type: 'wood'
      });
      
      return response.items || [];
    },
    enabled: (!!userCompany || isAdmin === true) && companyData !== undefined,
  });


}
