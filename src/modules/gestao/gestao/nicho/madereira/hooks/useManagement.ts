
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

export interface BIReport {
  id: string;
  user_id: string;
  report_name: string;
  report_type: 'financial' | 'commercial' | 'operational' | 'strategic';
  description?: string;
  sql_query?: string;
  chart_config?: unknown;
  schedule_frequency?: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  is_active: boolean;
  last_generated?: string;
  created_at: string;
  updated_at: string;
}

export interface ManagementIndicator {
  id: string;
  user_id: string;
  indicator_name: string;
  category: 'financial' | 'commercial' | 'operational' | 'hr';
  current_value?: number;
  target_value?: number;
  unit?: string;
  calculation_method?: string;
  trend?: 'up' | 'down' | 'stable';
  status: 'critical' | 'warning' | 'normal' | 'excellent';
  last_updated?: string;
  created_at: string;
}

export interface Alert {
  id: string;
  user_id: string;
  title: string;
  message: string;
  alert_type: 'info' | 'warning' | 'error' | 'success';
  priority: 'low' | 'medium' | 'high' | 'critical';
  is_read: boolean;
  action_url?: string;
  expires_at?: string;
  created_at: string;
}

export const useBIReports = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['bi-reports', user?.id],
    queryFn: async (): Promise<BIReport[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.BI_REPORTS)
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching BI reports:', error);
        throw error;
      }
      return (data || []) as BIReport[];
    },
    enabled: !!user,
  });
};

export const useManagementIndicators = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['management-indicators', user?.id],
    queryFn: async (): Promise<ManagementIndicator[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.MANAGEMENT_INDICATORS)
        .select('*')
        .eq('user_id', user.id)
        .order('category', { ascending: true });

      if (error) {
        console.error('Error fetching management indicators:', error);
        throw error;
      }
      return (data || []) as ManagementIndicator[];
    },
    enabled: !!user,
  });
};

export const useAlerts = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['alerts', user?.id],
    queryFn: async (): Promise<Alert[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.ALERTS)
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Error fetching alerts:', error);
        throw error;
      }
      return (data || []) as Alert[];
    },
    enabled: !!user,
  });
};

export const useCreateAlert = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (alertData: {
      title: string;
      message: string;
      alert_type?: 'info' | 'warning' | 'error' | 'success';
      priority?: 'low' | 'medium' | 'high' | 'critical';
      action_url?: string;
      expires_at?: string;
    }) => {
      const { data, error } = await supabase.rpc('create_alert', {
        p_title: alertData.title,
        p_message: alertData.message,
        p_alert_type: alertData.alert_type || 'info',
        p_priority: alertData.priority || 'medium',
        p_action_url: alertData.action_url,
        p_expires_at: alertData.expires_at
      });

      if (error) {
        console.error('Error creating alert:', error);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      toast.success('Alerta criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar alerta:', error);
      toast.error('Erro ao criar alerta');
    },
  });
};

export const useMarkAlertAsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (alertId: string) => {
      const { data, error } = await supabase
        .from(TABLES.ALERTS)
        .update({ is_read: true })
        .eq('id', alertId)
        .select()
        .single();

      if (error) {
        console.error('Error marking alert as read:', error);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    },
    onError: (error) => {
      console.error('Erro ao marcar alerta como lido:', error);
      toast.error('Erro ao atualizar alerta');
    },
  });
};
