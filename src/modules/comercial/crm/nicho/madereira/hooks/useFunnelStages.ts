/**
 * Hook para gerenciamento de estágios do funil
 */

import { useQuery } from '@tanstack/react-query';

export interface Stage {
  id: string;
  name: string;
  order: number;
  funnel_id: string;
  color?: string;
  created_at?: string;
}

export const useFunnelStages = (funnelId?: string) => {
  return useQuery({
    queryKey: ['funnel-stages', funnelId],
    queryFn: async () => {
      // Placeholder - retorna array vazio
      return [] as Stage[];
    },
    enabled: !!funnelId
  });
};

export default useFunnelStages;
