
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

export interface Referral {
  id: string;
  user_id: string;
  referrer_name: string;
  referrer_email?: string;
  referrer_phone?: string;
  referred_name: string;
  referred_email?: string;
  referred_phone?: string;
  deal_id?: string;
  status: 'pending' | 'contacted' | 'qualified' | 'converted' | 'rejected';
  referral_source: 'client' | 'partner' | 'employee' | 'campaign';
  commission_percentage: number;
  estimated_value: number;
  conversion_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ReferralCommission {
  id: string;
  referral_id: string;
  commission_amount: number;
  payment_status: 'pending' | 'approved' | 'paid' | 'cancelled';
  payment_date?: string;
  payment_method?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export const useReferrals = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['referrals', user?.id],
    queryFn: async (): Promise<Referral[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('referrals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as Referral[];
    },
    enabled: !!user,
  });
};

export const useReferralCommissions = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['referral-commissions', user?.id],
    queryFn: async (): Promise<ReferralCommission[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('referral_commissions')
        .select(`
          *,
          referrals!inner(user_id)
        `)
        .eq('referrals.user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data?.map(item => ({
        id: item.id,
        referral_id: item.referral_id,
        commission_amount: item.commission_amount,
        payment_status: item.payment_status,
        payment_date: item.payment_date,
        payment_method: item.payment_method,
        notes: item.notes,
        created_at: item.created_at,
        updated_at: item.updated_at,
      })) || []) as ReferralCommission[];
    },
    enabled: !!user,
  });
};

export const useCreateReferral = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (referralData: Omit<Referral, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('referrals')
        .insert({
          ...referralData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['referrals'] });
      toast.success('Indicação criada com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar indicação:', error);
      toast.error('Erro ao criar indicação');
    },
  });
};

export const useUpdateReferralStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status, conversionDate }: { 
      id: string; 
      status: Referral['status']; 
      conversionDate?: string 
    }) => {
      const updateData: unknown = { status };
      if (conversionDate) {
        updateData.conversion_date = conversionDate;
      }

      const { data, error } = await supabase
        .from('referrals')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['referrals'] });
      toast.success('Status da indicação atualizado!');
    },
    onError: (error) => {
      console.error('Erro ao atualizar status:', error);
      toast.error('Erro ao atualizar status da indicação');
    },
  });
};
