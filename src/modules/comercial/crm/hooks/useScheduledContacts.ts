
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

export interface ScheduledContact {
  id: string;
  deal_id: string | null;
  title: string;
  description: string | null;
  scheduled_date: string;
  contact_type: 'call' | 'meeting' | 'email' | 'whatsapp';
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
  assigned_to: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export const useScheduledContacts = (dealId?: string) => {
  return useQuery({
    queryKey: ['scheduled-contacts', dealId],
    queryFn: async () => {
      let query = supabase
        .from('scheduled_contacts')
        .select('*')
        .order('scheduled_date', { ascending: true });

      if (dealId) {
        query = query.eq('deal_id', dealId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as ScheduledContact[];
    },
  });
};

export const useCreateScheduledContact = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (contact: Omit<ScheduledContact, 'id' | 'created_at' | 'updated_at' | 'created_by'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('scheduled_contacts')
        .insert([{ ...contact, created_by: user.id }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scheduled-contacts'] });
      toast({
        title: "Contato agendado!",
        description: "Agendamento criado com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao agendar contato",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};
