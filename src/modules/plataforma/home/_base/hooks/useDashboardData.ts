/**
 * Dashboard Data Hooks
 * 
 * Hooks centralizados para buscar dados do dashboard
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { useDashboardMetrics } from './useDashboardMetrics';

/**
 * Hook para buscar métricas do dashboard
 */
export { useDashboardMetrics };

import { useRealtimeSync } from '@/core/hooks/useRealtimeSync';

/**
 * Hook para buscar notificações do usuário
 */
export const useDashboardNotifications = (userId: string | null) => {
  // Sync em tempo real para notificações
  useRealtimeSync({
    table: 'notifications',
    schema: 'core',
    queryKey: ['dashboard-notifications', userId],
    filter: userId ? `user_id=eq.${userId}` : undefined,
    enabled: !!userId
  });

  return useQuery({
    queryKey: ['dashboard-notifications', userId],
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from('vw_core_notifications')
        .select('*')
        .eq('user_id', userId)
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error('[useDashboardNotifications] Erro:', error);
        return [];
      }

      return data || [];
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutos
  });
};


/**
 * Hook para buscar perfil do usuário
 */
export const useUserProfile = () => {
  return useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return null;

      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('[useUserProfile] Erro:', error);
        return null;
      }

      return data;
    },
    staleTime: 1000 * 60 * 10, // 10 minutos
  });
};


