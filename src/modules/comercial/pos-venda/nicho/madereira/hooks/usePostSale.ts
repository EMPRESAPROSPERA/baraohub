
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

export interface PostSaleEvent {
  id: string;
  user_id: string;
  deal_id?: string;
  event_type: 'assembly' | 'refund' | 'cancellation' | 'complaint' | 'maintenance';
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  scheduled_date?: string;
  completed_date?: string;
  amount: number;
  created_at: string;
  updated_at: string;
}

export interface CancellationRequest {
  id: string;
  user_id: string;
  client_name: string;
  contract_number?: string;
  request_date: string;
  reason: string;
  status: 'pending' | 'reviewing' | 'approved' | 'rejected' | 'completed';
  refund_amount: number;
  processing_notes?: string;
  approved_by?: string;
  approved_date?: string;
  created_at: string;
  updated_at: string;
}

export const usePostSaleEvents = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['post-sale-events', user?.id],
    queryFn: async (): Promise<PostSaleEvent[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('post_sale_events')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as PostSaleEvent[];
    },
    enabled: !!user,
  });
};

export const useCancellationRequests = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['cancellation-requests', user?.id],
    queryFn: async (): Promise<CancellationRequest[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('cancellation_requests')
        .select('*')
        .eq('user_id', user.id)
        .order('request_date', { ascending: false });

      if (error) throw error;
      return (data || []) as CancellationRequest[];
    },
    enabled: !!user,
  });
};

export const useCreatePostSaleEvent = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (eventData: Omit<PostSaleEvent, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('post_sale_events')
        .insert({
          ...eventData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post-sale-events'] });
      toast.success('Evento pós-venda criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar evento:', error);
      toast.error('Erro ao criar evento pós-venda');
    },
  });
};

export const useCreateCancellationRequest = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (requestData: Omit<CancellationRequest, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('cancellation_requests')
        .insert({
          ...requestData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cancellation-requests'] });
      toast.success('Solicitação de cancelamento criada!');
    },
    onError: (error) => {
      console.error('Erro ao criar solicitação:', error);
      toast.error('Erro ao criar solicitação de cancelamento');
    },
  });
};
