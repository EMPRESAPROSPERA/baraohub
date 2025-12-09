/**
 * Hook para criar leads manualmente
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useToast } from '@/core/ui/hooks/useToast';

export interface CreateLeadData {
  name: string; // OBRIGATÓRIO
  email?: string;
  phone?: string;
  source?: string;
  status?: 'new' | 'contacted' | 'qualified' | 'converted' | 'lost';
  interest?: string;
  budget_range?: string;
  assigned_to?: string;
  notes?: string;
}

export const useCreateLead = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();

  return useMutation({
    mutationFn: async (leadData: CreateLeadData) => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada. Selecione uma empresa primeiro.');
      }

      if (!leadData.name || leadData.name.trim() === '') {
        throw new Error('Nome é obrigatório');
      }

      const { data, error } = await supabase
        .from('mod_marketing_leads')
        .insert([{
          name: leadData.name.trim(),
          email: leadData.email?.trim() || null,
          phone: leadData.phone?.trim() || null,
          source: leadData.source || 'Manual',
          status: leadData.status || 'new',
          interest: leadData.interest?.trim() || null,
          budget_range: leadData.budget_range?.trim() || null,
          hub_company_id: companyScope.companyId,
          company_id: companyScope.companyId,
          assigned_to: leadData.assigned_to || null,
          notes: leadData.notes?.trim() || null,
        }])
        .select()
        .single();

      if (error) {
        console.error('Erro ao criar lead:', error);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      toast({
        title: "Lead criado!",
        description: "Lead cadastrado com sucesso.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao criar lead",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });
};

