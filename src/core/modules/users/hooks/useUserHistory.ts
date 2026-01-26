import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { debug } from '@/core/modules/debug-control';

export interface UserHistoryEntry {
  id: string;
  user_id: string;
  changed_by: string;
  action: string;
  field_changed?: string;
  old_value?: string;
  new_value?: string;
  created_at: string;
  changed_by_user?: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

export const useUserHistory = (userId?: string) => {
  return useQuery({
    queryKey: ['user-history', userId],
    queryFn: async () => {
      if (!userId) throw new Error('User ID is required');
      
      debug.permissions('📜 Buscando histórico do usuário:', userId);
      
      const { data, error } = await supabase
        .from('user_profile_history')
        .select(`
          *,
          changed_by_user:changed_by(id, first_name, last_name)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (error) {
        debug.permissions('❌ Erro ao buscar histórico:', error);
        throw error;
      }
      
      debug.permissions('✅ Histórico carregado:', { count: data?.length || 0 });
      return data as UserHistoryEntry[];
    },
    enabled: !!userId,
    staleTime: 30 * 1000, // 30 segundos
  });
};

export const useRecentChanges = (limit: number = 50) => {
  return useQuery({
    queryKey: ['recent-changes', limit],
    queryFn: async () => {
      debug.permissions('📊 Buscando mudanças recentes...');
      
      const { data, error } = await supabase
        .from('user_profile_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      
      if (error) {
        debug.permissions('❌ Erro ao buscar mudanças recentes:', error);
        throw error;
      }
      
      // Buscar informações dos usuários separadamente
      if (data && data.length > 0) {
        const userIds = [...new Set([...data.map(h => h.user_id), ...data.map(h => h.changed_by)].filter(Boolean))];
        
        const { data: profiles } = await supabase
          .from('vw_core_profiles')
          .select('id, first_name, last_name, email')
          .in('id', userIds);
        
        const profilesMap = new Map(profiles?.map(p => [p.id, p]) || []);
        
        const enrichedData = data.map(history => ({
          ...history,
          user: profilesMap.get(history.user_id),
          changed_by_user: profilesMap.get(history.changed_by)
        }));
        
        debug.permissions('✅ Mudanças recentes carregadas:', { count: enrichedData.length });
        return enrichedData;
      }
      
      debug.permissions('✅ Mudanças recentes carregadas:', { count: 0 });
      return data || [];
    },
    staleTime: 30 * 1000, // 30 segundos
  });
};

/**
 * Formata a entrada do histórico para exibição
 */
export const formatHistoryEntry = (entry: UserHistoryEntry): string => {
  const actionLabels: Record<string, string> = {
    'update_profile': 'Perfil atualizado',
    'change_role': 'Role alterado',
    'change_permissions': 'Permissões alteradas',
    'change_status': 'Status alterado',
    'change_access_level': 'Nível de acesso alterado',
  };
  
  const fieldLabels: Record<string, string> = {
    'first_name': 'Primeiro nome',
    'last_name': 'Sobrenome',
    'email': 'Email',
    'phone': 'Telefone',
    'avatar_url': 'Avatar',
    'bio': 'Biografia',
    'company': 'Empresa',
    'department': 'Departamento',
    'job_title': 'Cargo',
    'role': 'Role',
    'status': 'Status',
    'access_level': 'Nível de acesso',
    'is_active': 'Ativo',
  };
  
  const action = actionLabels[entry.action] || entry.action;
  const field = entry.field_changed ? fieldLabels[entry.field_changed] || entry.field_changed : '';
  
  let description = action;
  if (field) {
    description += `: ${field}`;
  }
  if (entry.old_value && entry.new_value) {
    description += ` (${entry.old_value} → ${entry.new_value})`;
  } else if (entry.new_value) {
    description += ` → ${entry.new_value}`;
  }
  
  return description;
};

