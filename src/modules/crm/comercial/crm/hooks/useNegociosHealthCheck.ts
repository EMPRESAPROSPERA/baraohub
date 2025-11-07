
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useNegociosHealthCheck = () => {
  return useQuery({
    queryKey: ['negocios-health-check'],
    queryFn: async () => {
      console.log('🔍 Executando health check dos negócios...');
      
      try {
        // Teste 1: Buscar negócios básicos
        const { data: basicNegocios, error: basicError } = await supabase
          .from('mod_comercial_crm_negocios')
          .select('id, title, stage, funnel_id')
          .limit(5);

        if (basicError) {
          console.error('❌ Erro na consulta básica:', basicError);
          return { status: 'error', error: basicError, step: 'basic_query' };
        }

        // Teste 2: Buscar com relacionamento de profiles
        const { data: withProfiles, error: profilesError } = await supabase
          .from('mod_comercial_crm_negocios')
          .select(`
            id, 
            title,
            assigned_user:profiles!negocios_assigned_to_profiles_fkey(id, first_name, last_name)
          `)
          .limit(3);

        if (profilesError) {
          console.error('❌ Erro na consulta com profiles:', profilesError);
          return { status: 'error', error: profilesError, step: 'profiles_query' };
        }

        // Teste 3: Buscar com relacionamento de companies
        const { data: withCompanies, error: companiesError } = await supabase
          .from('mod_comercial_crm_negocios')
          .select(`
            id, 
            title,
            companies(id, name)
          `)
          .limit(3);

        if (companiesError) {
          console.error('❌ Erro na consulta com companies:', companiesError);
          return { status: 'error', error: companiesError, step: 'companies_query' };
        }

        console.log('✅ Health check concluído com sucesso');
        return {
          status: 'success',
          basicCount: basicNegocios?.length || 0,
          profilesCount: withProfiles?.length || 0,
          companiesCount: withCompanies?.length || 0
        };

      } catch (error) {
        console.error('❌ Erro geral no health check:', error);
        return { status: 'error', error, step: 'general' };
      }
    },
    staleTime: 30 * 1000, // 30 segundos
    gcTime: 60 * 1000, // 1 minuto
  });
};
