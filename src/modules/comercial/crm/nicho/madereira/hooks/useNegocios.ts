/**
 * Hook para gerenciamento de negócios/deals
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Negocio } from '../types';

import { useRealtimeSync } from '@/core/hooks/useRealtimeSync';

export const useNegocios = (companyId?: string) => {
  // Sync real-time para negócios
  useRealtimeSync({
    schema: 'mod_crm',
    table: 'funnel_stages',
    queryKey: ['negocios', companyId],
    filter: companyId ? `company_id=eq.${companyId}` : undefined,
    enabled: !!companyId
  });

  return useQuery({
    queryKey: ['negocios', companyId],
    queryFn: async () => {
      // ... search for actual implementation ...
      return [] as Negocio[];
    },
    enabled: !!companyId
  });
};

export default useNegocios;
