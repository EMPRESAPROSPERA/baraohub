import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';

export interface ScopeOption {
  value: string;
  label: string;
  isGlobal: boolean;
  description?: string;
}

export function useScopeOptions() {
  return useQuery<ScopeOption[]>({
    queryKey: ['scope-options'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_hub_scope_sets')
        .select('id, name, description, is_global')
        .order('name');

      if (error) throw error;

      const options: ScopeOption[] = [
        {
          value: 'global',
          label: 'Global (Todas empresas)',
          isGlobal: true,
          description: 'Visível para todas as empresas'
        }
      ];

      if (data) {
        data.forEach(scope => {
          options.push({
            value: scope.id,
            label: scope.name,
            isGlobal: scope.is_global || false,
            description: scope.description || undefined
          });
        });
      }

      return options;
    }
  });
}
