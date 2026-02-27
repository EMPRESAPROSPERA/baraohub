/**
 * Hook para indicações - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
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
  hub_company_id?: string;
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
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export const useReferrals = () => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['referrals', companyId, user?.id],
    queryFn: async (): Promise<Referral[]> => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('referrals')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as Referral[];
    },
    enabled: !!user && !!companyId,
  });
};

export const useReferralCommissions = () => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['referral-commissions', companyId, user?.id],
    queryFn: async (): Promise<ReferralCommission[]> => {
      if (!user || !companyId) return [];

      const { data, error } = await supabase
        .from('referral_commissions')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as ReferralCommission[];
    },
    enabled: !!user && !!companyId,
  });
};

export const useCreateReferral = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (referralData: Omit<Referral, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'hub_company_id'>) => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('referrals')
        .insert({
          ...referralData,
          user_id: user.id,
          hub_company_id: companyId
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

