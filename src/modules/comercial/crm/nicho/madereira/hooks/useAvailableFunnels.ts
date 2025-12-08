/**
 * Hook para funis disponíveis - Placeholder
 */
import { useQuery } from '@tanstack/react-query';

export const useAvailableFunnels = (companyId?: string) => {
  return useQuery({
    queryKey: ['available-funnels', companyId],
    queryFn: async () => [],
    enabled: !!companyId
  });
};

export default useAvailableFunnels;
