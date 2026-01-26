import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/core/lib/supabase";

export const useUserCompany = () => {
  return useQuery({
    queryKey: ['user-company'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) {
        throw new Error('No authenticated user');
      }

      const { data: profile, error } = await supabase
        .from('vw_core_profiles')
        .select('user_id, role, status')
        .eq('user_id', user.user.id)
        .maybeSingle();

      if (error) {
        console.error('[useUserCompany] Erro ao buscar perfil:', error);
        throw error;
      }

      // core_profiles não tem mais company_id (sistema multi-tenant novo)
      // Retornar dados básicos sem company
      return {
        userId: user.user.id,
        companyId: null,
        companyCode: null,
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