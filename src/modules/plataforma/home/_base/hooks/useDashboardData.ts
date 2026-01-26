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
 * Hook para buscar KPIs dos módulos
 */
export const useModuleKPIs = (companyId?: string | null, role?: string) => {
  return useQuery({
    queryKey: ['module-kpis', companyId, role],
    queryFn: async () => {
      console.log('[useModuleKPIs] 🎯 Buscando KPIs para companyId:', companyId);

      // Retornar dados mock por enquanto
      // TODO: Implementar busca real dos KPIs quando as tabelas estiverem prontas
      return {
        gestaoInterna: {
          reunioes: 12,
          acoes: 45,
          concluidas: 78,
        },
        marketing: {
          roas: 3.2,
          cac: 150,
          ctr: 2.5,
        },
        comercial: {
          leads: 156,
          conversion: 18.5,
          nps: 8.7,
        },
        producao: {
          inProduction: 23,
          delivered: 145,
          onTimeDelivery: 92,
        },
        logistica: {
          deliveries: 89,
          onTime: 94.5,
          totalKm: 2847.3,
        },
        rh: {
          employees: 45,
          attendance: 96,
          overtime: 120,
        },
        estoque: {
          totalPieces: 1245,
          lowStock: 12,
          cubicMetersByEssence: {
            cumaru: { totalM3: 15.5 },
            ipe: { totalM3: 22.3 },
            jatoba: { totalM3: 18.7 },
          },
        },
        fornecedores: {
          activeSuppliers: 28,
          pendingOrders: 15,
          onTimeDelivery: 88,
        },
        financeiro: {
          monthlyRevenue: 450.5,
          targetProgress: 75.2,
          breakEven: 320,
        },
      };
    },
    enabled: !!companyId,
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


