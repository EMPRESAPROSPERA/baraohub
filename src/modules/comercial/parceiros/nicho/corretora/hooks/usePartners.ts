/**
 * Hook para parceiros - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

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
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export interface PartnerCategory {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  commission_rate: number;
  hub_company_id?: string;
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
  hub_company_id?: string;
  created_at: string;
}

export const usePartners = () => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['partners', companyId, user?.id],
    queryFn: async (): Promise<Partner[]> => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const query = supabase
        .from('partners')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as Partner[];
    },
    enabled: !!user && !!companyId,
  });
};

export const usePartnerCategories = () => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['partner-categories', companyId, user?.id],
    queryFn: async (): Promise<PartnerCategory[]> => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const query = supabase
        .from('partner_categories')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name', { ascending: true });

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as PartnerCategory[];
    },
    enabled: !!user && !!companyId,
  });
};

export const usePartnerPerformance = (partnerId?: string) => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['partner-performance', companyId, partnerId],
    queryFn: async (): Promise<PartnerPerformance[]> => {
      if (!companyId) throw new Error('Empresa não identificada');

      let query = supabase
        .from('partner_performance')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('year', { ascending: false })
        .order('month', { ascending: false });

      if (partnerId) {
        query = query.eq('partner_id', partnerId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as PartnerPerformance[];
    },
    enabled: !!companyId,
  });
};

export const useCreatePartner = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (partnerData: Omit<Partner, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('partners')
        .insert({
          ...partnerData,
          user_id: user.id,
          hub_company_id: companyId,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      toast({
        title: "Sucesso",
        description: "Parceiro criado com sucesso!",
      });
    },
    onError: (error) => {
      console.error('Erro ao criar parceiro:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar parceiro",
        variant: "destructive",
      });
    },
  });
};

