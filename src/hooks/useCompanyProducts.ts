import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useCompanyProducts = (companyType: "madeiras" | "moveis" | "") => {
  return useQuery({
    queryKey: ['products', companyType],
    queryFn: async () => {
      if (!companyType) return [];
      
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      // Get company_id based on company type
      const { data: companies, error: companiesError } = await supabase
        .from('companies')
        .select('id, code')
        .in('code', companyType === 'madeiras' ? ['MADEREIRA'] : ['MOVEIS']);

      if (companiesError) throw companiesError;
      
      const targetCompany = companies[0];
      if (!targetCompany) return [];

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('company_id', targetCompany.id)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data;
    },
    enabled: !!companyType,
    staleTime: 5 * 60 * 1000, // 5 minutos - produtos não mudam frequentemente
    gcTime: 15 * 60 * 1000, // 15 minutos - cache longo para produtos
    refetchOnWindowFocus: false,
  });
};