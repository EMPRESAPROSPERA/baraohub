import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface VendedorParceiro {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: 'vendedor' | 'parceiro';
  full_name: string;
}

export const useVendedoresParceiros = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['vendedores-parceiros'],
    queryFn: async (): Promise<VendedorParceiro[]> => {
      if (!user) throw new Error('User not authenticated');

      console.log('🔍 Buscando vendedores e parceiros ativos...');

      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select('id, first_name, last_name, email, role')
        .in('role', ['vendedor', 'parceiro'])
        .eq('status', 'approved')
        .eq('is_active', true)
        .order('first_name', { ascending: true });

      if (error) {
        console.error('❌ Erro ao buscar vendedores e parceiros:', error);
        throw error;
      }

      // Processar dados para incluir nome completo
      const processed = (data || []).map(person => ({
        ...person,
        full_name: `${person.first_name || ''} ${person.last_name || ''}`.trim() || person.email
      })) as VendedorParceiro[];

      console.log('✅ Vendedores e parceiros encontrados:', processed.length);
      return processed;
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 10, // Cache por 10 minutos
    refetchOnWindowFocus: false,
  });
};