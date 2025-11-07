
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface ActivityLogEntry {
  id: string;
  deal_id: string;
  activity_type: 'task' | 'call' | 'stage_change' | 'note' | 'tag' | 'meeting' | 'email' | 'proposal';
  title: string;
  description?: string;
  metadata: Record<string, any>;
  created_by: string;
  created_at: string;
}

export const useActivityLog = (dealId?: string) => {
  const queryClient = useQueryClient();

  const { data: activities, isLoading } = useQuery({
    queryKey: ['activity-log', dealId],
    queryFn: async () => {
      if (!dealId) return [];
      
      const { data, error } = await supabase
        .from('activity_log')
        .select('*')
        .eq('deal_id', dealId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as ActivityLogEntry[];
    },
    enabled: !!dealId
  });

  const logActivity = useMutation({
    mutationFn: async (activity: Omit<ActivityLogEntry, 'id' | 'created_by' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('activity_log')
        .insert([{
          ...activity,
          created_by: (await supabase.auth.getUser()).data.user?.id || ''
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activity-log', dealId] });
    },
    onError: (error) => {
      console.error('Erro ao registrar atividade:', error);
      toast.error('Erro ao registrar atividade');
    }
  });

  // Função helper para registrar diferentes tipos de atividade
  const logStageChange = (dealId: string, fromStage: string, toStage: string) => {
    logActivity.mutate({
      deal_id: dealId,
      activity_type: 'stage_change',
      title: `Stage alterado de ${fromStage} para ${toStage}`,
      metadata: { from_stage: fromStage, to_stage: toStage }
    });
  };

  const logTaskCreated = (dealId: string, taskTitle: string, taskId: string) => {
    logActivity.mutate({
      deal_id: dealId,
      activity_type: 'task',
      title: `Tarefa criada: ${taskTitle}`,
      metadata: { task_id: taskId, action: 'created' }
    });
  };

  const logTagAdded = (dealId: string, tagName: string) => {
    logActivity.mutate({
      deal_id: dealId,
      activity_type: 'tag',
      title: `Tag adicionada: ${tagName}`,
      metadata: { tag_name: tagName, action: 'added' }
    });
  };

  const logMeetingScheduled = (dealId: string, meetingTitle: string, scheduledDate: string) => {
    logActivity.mutate({
      deal_id: dealId,
      activity_type: 'meeting',
      title: `Reunião agendada: ${meetingTitle}`,
      metadata: { scheduled_date: scheduledDate, action: 'scheduled' }
    });
  };

  const logNote = (dealId: string, noteContent: string) => {
    logActivity.mutate({
      deal_id: dealId,
      activity_type: 'note',
      title: 'Nota adicionada',
      description: noteContent,
      metadata: { action: 'added' }
    });
  };

  return {
    activities: activities || [],
    isLoading,
    logActivity,
    logStageChange,
    logTaskCreated,
    logTagAdded,
    logMeetingScheduled,
    logNote
  };
};
