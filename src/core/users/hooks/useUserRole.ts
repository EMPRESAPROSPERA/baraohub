import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type UserRole = 
  | 'colaborador'
  | 'gerente_logistica' 
  | 'gerente_producao'
  | 'gerente_marketing'
  | 'gerente_financeiro'
  | 'gerente_comercial'
  | 'gerente_rh'
  | 'gerente_geral'
  | 'admin_grupo'
  | 'superadmin';

export const useUserRole = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['user-role'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      return profile?.role as UserRole;
    },
  });

  const role = data || ('colaborador' as UserRole);
  const isAdmin = role === 'superadmin' || role === 'admin_grupo';
  const isSupervisor = role === 'gerente_geral' || isAdmin;

  return { role, isAdmin, isSupervisor, isLoading };
};
