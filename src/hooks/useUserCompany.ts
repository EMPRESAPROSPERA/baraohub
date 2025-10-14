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
        .from('profiles')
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
    staleTime: 5 * 60 * 1000, // 5 minutos de cache
    retry: 2, // Reduzido de 3 para 2
    refetchOnWindowFocus: false
  });
};