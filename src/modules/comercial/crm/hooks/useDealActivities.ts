
import { useActivityLog } from './useActivityLog';
import { useTasks } from './useTasks';
import { useScheduledContacts } from './useScheduledContacts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useDealActivities = (dealId: string) => {
  const queryClient = useQueryClient();
  const { activities, logActivity, logStageChange, logTaskCreated, logTagAdded, logMeetingScheduled } = useActivityLog(dealId);
  const tasksResult = useTasks(dealId);
  const contactsResult = useScheduledContacts(dealId);

  // Safely extract data with fallbacks
  const tasks = tasksResult?.data || [];
  const contacts = contactsResult?.data || [];

  // Função unificada para criar tarefa com log
  const createTaskWithLog = useMutation({
    mutationFn: async (taskData: any) => {
      // Create task directly via supabase since we need to ensure consistent API
      const { data, error } = await supabase
        .from('tasks')
        .insert([{
          ...taskData,
          deal_id: dealId,
          created_by: (await supabase.auth.getUser()).data.user?.id
        }])
        .select()
        .single();

      if (error) throw error;
      
      logTaskCreated(dealId, data.title, data.id);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', dealId] });
      queryClient.invalidateQueries({ queryKey: ['activity-log', dealId] });
      toast.success('Tarefa criada e registrada no histórico!');
    }
  });

  // Função unificada para agendar contato com log
  const scheduleContactWithLog = useMutation({
    mutationFn: async (contactData: any) => {
      const { data, error } = await supabase
        .from('scheduled_contacts')
        .insert([{
          ...contactData,
          deal_id: dealId,
          created_by: (await supabase.auth.getUser()).data.user?.id
        }])
        .select()
        .single();

      if (error) throw error;
      
      logMeetingScheduled(dealId, data.title, data.scheduled_date);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduled-contacts', dealId] });
      queryClient.invalidateQueries({ queryKey: ['activity-log', dealId] });
      toast.success('Contato agendado e registrado no histórico!');
    }
  });

  // Função para atualizar stage do negócio com log
  const updateDealStage = useMutation({
    mutationFn: async ({ newStage, currentStage }: { newStage: string; currentStage: string }) => {
      const { data, error } = await supabase
        .from('mod_comercial_crm_negocios')
        .update({ stage: newStage })
        .eq('id', dealId)
        .select()
        .single();

      if (error) throw error;
      
      logStageChange(dealId, currentStage, newStage);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      queryClient.invalidateQueries({ queryKey: ['activity-log', dealId] });
      toast.success('Stage atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao atualizar stage:', error);
      toast.error('Erro ao atualizar stage');
    }
  });

  // Função para adicionar tag com log
  const addTagWithLog = (tagName: string) => {
    logTagAdded(dealId, tagName);
    toast.success(`Tag "${tagName}" adicionada!`);
  };

  return {
    // Dados
    activities,
    tasks,
    contacts,
    
    // Actions com log automático
    createTaskWithLog,
    scheduleContactWithLog,
    updateDealStage,
    addTagWithLog,
    
    // Log functions diretas
    logActivity,
    logStageChange,
    logTaskCreated,
    logTagAdded,
    logMeetingScheduled
  };
};
