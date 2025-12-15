/**
 * Hook para gerenciamento de estágios do funil
 */

import { useQuery } from '@tanstack/react-query';
import type { Stage } from '../types';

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
