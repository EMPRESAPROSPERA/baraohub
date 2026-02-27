/**
 * Hook para planejamento estratégico - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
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
  hub_company_id?: string;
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
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export const useStrategicGoals = () => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['strategic-goals', companyId, user?.id],
    queryFn: async (): Promise<StrategicGoal[]> => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('strategic_goals')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as StrategicGoal[];
    },
    enabled: !!user && !!companyId,
  });
};

export const useMilestones = (goalId: string) => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['milestones', companyId, goalId],
    queryFn: async (): Promise<Milestone[]> => {
      if (!companyId || !goalId) return [];

      const { data, error } = await supabase
        .from('milestones')
        .select('*')
        .eq('goal_id', goalId)
        .eq('hub_company_id', companyId)
        .order('target_date', { ascending: true });

      if (error) throw error;
      return (data || []) as Milestone[];
    },
    enabled: !!companyId && !!goalId,
  });
};

export const useCreateStrategicGoal = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (goalData: Omit<StrategicGoal, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'hub_company_id'>) => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('strategic_goals')
        .insert({
          ...goalData,
          user_id: user.id,
          hub_company_id: companyId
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
      if (!user) throw new Error('Usuário não autenticado');

      const { data: goal } = await supabase
        .from('strategic_goals')
        .select('current_value')
        .eq('id', goalId)
        .single();

      const { error: updateError } = await supabase
        .from('strategic_goals')
        .update({ current_value: newValue })
        .eq('id', goalId);

      if (updateError) throw updateError;

      return { goalId, previousValue: goal?.current_value || 0, newValue };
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
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (milestoneData: Omit<Milestone, 'id' | 'created_at' | 'updated_at' | 'hub_company_id'>) => {
      if (!companyId) throw new Error('Empresa não identificada');

      const { data, error } = await supabase
        .from('milestones')
        .insert({
          ...milestoneData,
          hub_company_id: companyId
        })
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

