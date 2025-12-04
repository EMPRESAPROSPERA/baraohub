/**
 * Hook para gerenciamento de negócios/deals
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Negocio {
  id: string;
  title: string;
  value: number;
  stage_id?: string;
  customer_id?: string;
  customer_name?: string;
  status?: 'open' | 'won' | 'lost';
  probability?: number;
  expected_close_date?: string;
  estimated_close_date?: string;
  notes?: string;
  description?: string;
  company_id?: string;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  funnel_id?: string;
  assigned_to?: string;
  assigned_user?: {
    id: string;
    name?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
  };
  stage?: string | {
    id: string;
    name: string;
    color?: string;
  };
  companies?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    document?: string;
  };
}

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
