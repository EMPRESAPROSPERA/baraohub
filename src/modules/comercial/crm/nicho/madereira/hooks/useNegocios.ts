/**
 * Hook para gerenciamento de negócios/deals
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Negocio } from '../types';

export const useNegocios = (companyId?: string) => {
  return useQuery({
    queryKey: ['negocios', companyId],
    queryFn: async () => {
      return [] as Negocio[];
    },
    enabled: !!companyId
  });
};

export default useNegocios;
