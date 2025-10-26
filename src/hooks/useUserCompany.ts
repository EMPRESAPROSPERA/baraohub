import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useUserCompany = () => {
  return useQuery({
    queryKey: ['user-company'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) {
        throw new Error('No authenticated user');
      }

      const { data: profile, error } = await supabase
        .from('core_profiles')
        .select('company_id, role, status')
        .eq('user_id', user.user.id)
        .single();

      if (error) {
        throw error;
      }

      // Fetch company details
      const { data: company } = await supabase
        .from('companies')
        .select('code')
        .eq('id', profile?.company_id)
        .single();

      return {
        userId: user.user.id,
        companyId: profile?.company_id,
        companyCode: company?.code,
        role: profile?.role,
        status: profile?.status
      };
    },
    enabled: true,
    staleTime: 10 * 60 * 1000, // 10 minutos - dados de usuário mudam raramente
    gcTime: 30 * 60 * 1000, // 30 minutos - cache longo
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
};