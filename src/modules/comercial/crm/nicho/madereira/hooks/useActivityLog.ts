import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useActivityLog = (dealId: string) => {
  const queryClient = useQueryClient();

  const logNote = useMutation({
    mutationFn: async ({ dealId, note }: { dealId: string; note: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('mod_comercial_crm_activity_logs')
        .insert({
          deal_id: dealId,
          user_id: user.id,
          activity_type: 'note',
          description: note,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        console.error('[useActivityLog] Erro ao salvar nota:', error);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activity-logs', dealId] });
      queryClient.invalidateQueries({ queryKey: ['negocio', dealId] });
    },
  });

  return {
    logNote: (dealId: string, note: string) => {
      return logNote.mutateAsync({ dealId, note });
    },
  };
};

