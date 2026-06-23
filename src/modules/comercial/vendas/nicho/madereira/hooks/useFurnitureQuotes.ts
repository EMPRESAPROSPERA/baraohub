import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Quotation, SalesRepository } from "@/modules/comercial/vendas/shared/repositories/SalesRepository";

export function useFurnitureQuotes(enabled = true, companyIdOverride?: string) {
  const { data: companyData, isAdmin } = useCompanyScope();
  const userCompany = companyIdOverride || companyData?.companyId;
  const userRole = companyData?.role;
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['quotations', userCompany, userRole],
    queryFn: async () => {
      if (!userCompany) return [];
      const response = await SalesRepository.list({
        page: 1,
        pageSize: 100,
        companyId: userCompany,
        type: 'furniture'
      });
      return response.items || [];
    },
    enabled: enabled && (!!userCompany || isAdmin === true) && companyData !== undefined
  });

  const useCreateProposal = () => useMutation({
    mutationFn: (data: Partial<Quotation>) => SalesRepository.create(data, userCompany || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    }
  });

  const useUpdateProposal = (id: string) => useMutation({
    mutationFn: (data: Partial<Quotation>) => SalesRepository.update(id, data, userCompany || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    }
  });

  const useDeleteProposal = () => useMutation({
    mutationFn: (id: string) => SalesRepository.delete(id, userCompany || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
    }
  });

  return {
    ...query,
    useCreateProposal,
    useUpdateProposal,
    useDeleteProposal
  };
}
