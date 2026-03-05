
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

export interface StrategicGoal {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  category: 'financial' | 'commercial' | 'operational' | 'strategic';
  target_value?: number;
  current_value: number;
  unit: string;
  start_date: string;
  target_date: string;
  status: 'draft' | 'active' | 'completed' | 'paused' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  goal_id: string;
  title: string;
  description?: string;
  target_date: string;
  completion_percentage: number;
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  created_at: string;
  updated_at: string;
}

export const useStrategicGoals = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['strategic-goals', user?.id],
    queryFn: async (): Promise<StrategicGoal[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('strategic_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as StrategicGoal[];
    },
    enabled: !!user,
  });
};

export const useMilestones = (goalId: string) => {
  return useQuery({
    queryKey: ['milestones', goalId],
    queryFn: async (): Promise<Milestone[]> => {
      const { data, error } = await supabase
        .from('milestones')
        .select('*')
        .eq('goal_id', goalId)
        .order('target_date', { ascending: true });

      if (error) throw error;
      return (data || []) as Milestone[];
    },
    enabled: !!goalId,
  });
};

export const useCreateStrategicGoal = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (goalData: Omit<StrategicGoal, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('strategic_goals')
        .insert({
          ...goalData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-goals'] });
      toast.success('Meta estratégica criada com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar meta:', error);
      toast.error('Erro ao criar meta estratégica');
    },
  });
};

export const useUpdateGoalProgress = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ goalId, newValue, notes }: { goalId: string; newValue: number; notes?: string }) => {
      if (!user) throw new Error('User not authenticated');

      // Get current value
      const { data: goal } = await supabase
        .from('strategic_goals')
        .select('current_value')
        .eq('id', goalId)
        .single();

      // Update goal
      const { error: updateError } = await supabase
        .from('strategic_goals')
        .update({ current_value: newValue })
        .eq('id', goalId);

      if (updateError) throw updateError;

      // Create update record
      const { error: logError } = await supabase
        .from('goal_updates')
        .insert({
          goal_id: goalId,
          previous_value: goal?.current_value || 0,
          new_value: newValue,
          notes,
          created_by: user.id,
        });

      if (logError) throw logError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategic-goals'] });
      toast.success('Progresso atualizado!');
    },
    onError: (error) => {
      console.error('Erro ao atualizar progresso:', error);
      toast.error('Erro ao atualizar progresso');
    },
  });
};

export const useCreateMilestone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (milestoneData: Omit<Milestone, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('milestones')
        .insert(milestoneData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['milestones', data.goal_id] });
      toast.success('Marco criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar marco:', error);
      toast.error('Erro ao criar marco');
    },
  });
};
