import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";

export interface MarketingChannel {
  id: string;
  code: string;
  name: string;
  is_digital: boolean;
}

export const useMarketingChannels = () => {
  return useQuery({
    queryKey: ['marketing-channels'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.MARKETING_CHANNELS)
        .select('*')
        .order('name', { ascending: true });
      
      if (error) throw error;
      return data as MarketingChannel[];
    },
    staleTime: 1000 * 60 * 60,
  });
};
