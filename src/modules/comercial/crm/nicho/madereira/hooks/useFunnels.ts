/**
 * Hook para gerenciamento de funis
 */
import { useQuery } from '@tanstack/react-query';
import type { Funnel } from '../types';

export const useFunnels = (companyId?: string) => {
  return useQuery({
    queryKey: ['funnels', companyId],
    queryFn: async () => [] as Funnel[],
    enabled: !!companyId
  });
};

export const useFunnelWithStages = (funnelId?: string) => {
  return useQuery({
    queryKey: ['funnel-with-stages', funnelId],
    queryFn: async () => null,
    enabled: !!funnelId
  });
};

export default useFunnels;
