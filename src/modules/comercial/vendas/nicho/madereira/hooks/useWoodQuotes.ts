import { useQuery } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Quotation, SalesRepository } from "@/modules/comercial/vendas/shared/repositories/SalesRepository";

export function useWoodQuotes(enabled = true) {
  const { data: companyData, isAdmin } = useCompanyScope();
  const userCompany = companyData?.companyId;
  const userRole = companyData?.role;

  return useQuery({
    queryKey: ["quotes", userCompany, userRole, "sale_wood"],
    queryFn: async () => {
      if (!userCompany) return [];
      
      const response = await SalesRepository.list({
        page: 1,
        pageSize: 100,
        companyId: userCompany,
        type: 'sale_wood'
      });
      
      return response.items || [];
    },
    enabled: enabled && (!!userCompany || isAdmin === true) && companyData !== undefined,
  });
}
