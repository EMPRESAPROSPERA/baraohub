
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

export interface Partner {
  id: string;
  user_id: string;
  name: string;
  company_name?: string;
  email?: string;
  phone?: string;
  document?: string;
  category_id?: string;
  partnership_type: 'commercial' | 'technical' | 'strategic' | 'supplier';
  status: 'active' | 'inactive' | 'pending' | 'suspended';
  commission_rate: number;
  contract_start_date?: string;
  contract_end_date?: string;
  address?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface PartnerCategory {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  commission_rate: number;
  created_at: string;
}

export interface PartnerPerformance {
  id: string;
  partner_id: string;
  month: number;
  year: number;
  deals_referred: number;
  deals_converted: number;
  total_revenue: number;
  commission_earned: number;
  performance_score: number;
  created_at: string;
}

export const usePartners = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['partners', user?.id],
    queryFn: async (): Promise<Partner[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('partners')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as Partner[];
    },
    enabled: !!user,
  });
};

export const usePartnerCategories = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['partner-categories', user?.id],
    queryFn: async (): Promise<PartnerCategory[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('partner_categories')
        .select('*')
        .eq('user_id', user.id)
        .order('name', { ascending: true });

      if (error) throw error;
      return (data || []) as PartnerCategory[];
    },
    enabled: !!user,
  });
};

export const usePartnerPerformance = (partnerId?: string) => {
  return useQuery({
    queryKey: ['partner-performance', partnerId],
    queryFn: async (): Promise<PartnerPerformance[]> => {
      let query = supabase
        .from('partner_performance')
        .select('*')
        .order('year', { ascending: false })
        .order('month', { ascending: false });

      if (partnerId) {
        query = query.eq('partner_id', partnerId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as PartnerPerformance[];
    },
    enabled: !!partnerId,
  });
};

export const useCreatePartner = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (partnerData: Omit<Partner, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('partners')
        .insert({
          ...partnerData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      toast.success('Parceiro criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar parceiro:', error);
      toast.error('Erro ao criar parceiro');
    },
  });
};

export const useCreatePartnerCategory = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (categoryData: Omit<PartnerCategory, 'id' | 'user_id' | 'created_at'>) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('partner_categories')
        .insert({
          ...categoryData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partner-categories'] });
      toast.success('Categoria criada com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar categoria:', error);
      toast.error('Erro ao criar categoria de parceiro');
    },
  });
};
