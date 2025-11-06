import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { WhatsAppIntegration } from '../types';

export const useWhatsAppIntegration = () => {
  const queryClient = useQueryClient();

  const { data: integrations, isLoading, error } = useQuery({
    queryKey: ['whatsapp-integrations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as WhatsAppIntegration[];
    },
    staleTime: 1000 * 30, // 30 seconds
  });

  const createIntegration = useMutation({
    mutationFn: async (integration: Omit<WhatsAppIntegration, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .insert(integration)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-integrations'] });
    },
  });

  const updateIntegration = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<WhatsAppIntegration> & { id: string }) => {
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-integrations'] });
    },
  });

  const deleteIntegration = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-integrations'] });
    },
  });

  return {
    integrations,
    isLoading,
    error,
    createIntegration,
    updateIntegration,
    deleteIntegration,
  };
};
