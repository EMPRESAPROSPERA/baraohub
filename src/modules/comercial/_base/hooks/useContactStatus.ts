/**
 * Hook para gerenciar status de contatos
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useToast } from '@/core/ui/hooks/useToast';
import type { ContactStatus } from '../types/Contact';

export const useUpdateContactStatus = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();

  return useMutation({
    mutationFn: async ({ contactId, status, convertedAt }: { 
      contactId: string; 
      status: ContactStatus;
      convertedAt?: string;
    }) => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      const updateData: unknown = {
        status,
        updated_at: new Date().toISOString(),
      };

      // Se mudou para customer, registrar converted_at
      if (status === 'customer' && !convertedAt) {
        updateData.converted_at = new Date().toISOString();
      }

      // Se mudou para customer, atualizar last_contact_at
      if (status === 'customer') {
        updateData.last_contact_at = new Date().toISOString();
      }

      const { data, error } = await supabase
        .from('vw_mod_comercial_contacts')
        .update(updateData)
        .eq('id', contactId)
        .eq('hub_company_id', companyScope.companyId)
        .select()
        .single();

      if (error) {
        console.error('[useUpdateContactStatus] Erro ao atualizar status:', error);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['contact'] });
      toast({
        title: "Status atualizado!",
        description: "Status do contato foi atualizado com sucesso.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao atualizar status",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });
};

export const useBulkUpdateContactStatus = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();

  return useMutation({
    mutationFn: async ({ contactIds, status }: { 
      contactIds: string[]; 
      status: ContactStatus;
    }) => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      const updateData: unknown = {
        status,
        updated_at: new Date().toISOString(),
      };

      // Se mudou para customer, registrar converted_at
      if (status === 'customer') {
        updateData.converted_at = new Date().toISOString();
        updateData.last_contact_at = new Date().toISOString();
      }

      const { data, error } = await supabase
        .from('vw_mod_comercial_contacts')
        .update(updateData)
        .in('id', contactIds)
        .eq('hub_company_id', companyScope.companyId)
        .select();

      if (error) {
        console.error('[useBulkUpdateContactStatus] Erro ao atualizar status em lote:', error);
        throw error;
      }

      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      toast({
        title: "Status atualizado!",
        description: `${data.length} contato(s) atualizado(s) com sucesso.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao atualizar status",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });
};

