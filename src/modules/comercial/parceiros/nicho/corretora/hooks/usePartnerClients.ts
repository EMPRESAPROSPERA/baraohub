/**
 * Hook para clientes de parceiros - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface PartnerClient {
  id: string;
  user_id: string;
  partner_id?: string;
  client_type: 'pessoa_fisica' | 'pessoa_juridica';
  status: 'lead' | 'prospect' | 'cliente' | 'inativo';
  nome: string;
  email?: string;
  telefone_comercial?: string;
  telefone_celular?: string;
  cep?: string;
  endereco?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  banco?: string;
  agencia?: string;
  conta?: string;
  cpf?: string;
  rg?: string;
  data_emissao_rg?: string;
  data_nascimento?: string;
  local_nascimento?: string;
  nacionalidade?: string;
  nome_mae?: string;
  profissao?: string;
  renda_mensal?: number;
  estado_civil?: string;
  nome_conjuge?: string;
  cpf_conjuge?: string;
  telefone_fixo?: string;
  razao_social?: string;
  cnpj?: string;
  inscricao_estadual?: string;
  data_constituicao?: string;
  ramo_atividade?: string;
  receita_mensal?: number;
  tags?: string[];
  notes?: string;
  credit_value?: number;
  contract_number?: string;
  sale_date?: string;
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export const usePartnerClients = () => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['partner-clients', companyId, user?.id],
    queryFn: async (): Promise<PartnerClient[]> => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const query = supabase
        .from('partner_clients')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as PartnerClient[];
    },
    enabled: !!user && !!companyId,
  });
};

export const useCreatePartnerClient = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (clientData: Omit<PartnerClient, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('partner_clients')
        .insert({
          ...clientData,
          user_id: user.id,
          hub_company_id: companyId,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partner-clients'] });
      toast({
        title: "Sucesso",
        description: "Cliente criado com sucesso!",
      });
    },
    onError: (error) => {
      console.error('Erro ao criar cliente:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar cliente",
        variant: "destructive",
      });
    },
  });
};

export const useUpdatePartnerClient = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (update: Partial<PartnerClient> & { id: string }) => {
      const { id, ...updates } = update;
      const { data, error } = await supabase
        .from('partner_clients')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partner-clients'] });
      toast({
        title: "Sucesso",
        description: "Cliente atualizado com sucesso!",
      });
    },
    onError: (error) => {
      console.error('Erro ao atualizar cliente:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar cliente",
        variant: "destructive",
      });
    },
  });
};

export const useDeletePartnerClient = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (clientId: string) => {
      const { error } = await supabase
        .from('partner_clients')
        .delete()
        .eq('id', clientId);

      if (error) throw error;
      return clientId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partner-clients'] });
      toast({
        title: "Sucesso",
        description: "Cliente removido com sucesso!",
      });
    },
    onError: (error) => {
      console.error('Erro ao remover cliente:', error);
      toast({
        title: "Erro",
        description: "Erro ao remover cliente",
        variant: "destructive",
      });
    },
  });
};

