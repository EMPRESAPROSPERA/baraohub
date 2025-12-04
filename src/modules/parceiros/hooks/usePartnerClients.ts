import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

export interface PartnerClient {
  id: string;
  user_id: string;
  partner_id?: string;
  client_type: 'pessoa_fisica' | 'pessoa_juridica';
  status: 'lead' | 'prospect' | 'cliente' | 'inativo';
  
  // Dados gerais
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
  
  // Dados bancários
  banco?: string;
  agencia?: string;
  conta?: string;
  
  // Pessoa física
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
  
  // Pessoa jurídica
  razao_social?: string;
  cnpj?: string;
  inscricao_estadual?: string;
  data_constituicao?: string;
  ramo_atividade?: string;
  receita_mensal?: number;
  
  // Metadados
  tags?: string[];
  notes?: string;
  credit_value?: number;
  contract_number?: string;
  sale_date?: string;
  created_at: string;
  updated_at: string;
}

export interface PartnerClientPartner {
  id: string;
  client_id: string;
  nome: string;
  cpf: string;
  rg?: string;
  data_emissao_rg?: string;
  cep?: string;
  endereco?: string;
  bairro?: string;
  cidade?: string;
  telefone_fixo?: string;
  telefone_celular?: string;
  email?: string;
  data_nascimento?: string;
  local_nascimento?: string;
  nacionalidade?: string;
  nome_mae?: string;
  profissao?: string;
  renda_mensal?: number;
  estado_civil?: string;
  nome_conjuge?: string;
  cpf_conjuge?: string;
  created_at: string;
  updated_at: string;
}

export const usePartnerClients = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['partner-clients', user?.id],
    queryFn: async (): Promise<PartnerClient[]> => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('partner_clients')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as PartnerClient[];
    },
    enabled: !!user,
  });
};

export const usePartnerClientPartners = (clientId?: string) => {
  return useQuery({
    queryKey: ['partner-client-partners', clientId],
    queryFn: async (): Promise<PartnerClientPartner[]> => {
      if (!clientId) return [];

      const { data, error } = await supabase
        .from('partner_client_partners')
        .select('*')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as PartnerClientPartner[];
    },
    enabled: !!clientId,
  });
};

export const useCreatePartnerClient = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (clientData: Omit<PartnerClient, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('partner_clients')
        .insert({
          ...clientData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partner-clients'] });
      toast.success('Cliente criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar cliente:', error);
      toast.error('Erro ao criar cliente');
    },
  });
};

export const useUpdatePartnerClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updateData }: Partial<PartnerClient> & { id: string }) => {
      const { data, error } = await supabase
        .from('partner_clients')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partner-clients'] });
      toast.success('Cliente atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao atualizar cliente:', error);
      toast.error('Erro ao atualizar cliente');
    },
  });
};

export const useDeletePartnerClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('partner_clients')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partner-clients'] });
      toast.success('Cliente excluído com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao excluir cliente:', error);
      toast.error('Erro ao excluir cliente');
    },
  });
};

export const useCreatePartnerClientPartner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (partnerData: Omit<PartnerClientPartner, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('partner_client_partners')
        .insert(partnerData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['partner-client-partners', data.client_id] });
      toast.success('Sócio adicionado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao adicionar sócio:', error);
      toast.error('Erro ao adicionar sócio');
    },
  });
};

export const useDeletePartnerClientPartner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, clientId }: { id: string; clientId: string }) => {
      const { error } = await supabase
        .from('partner_client_partners')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { clientId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['partner-client-partners', data.clientId] });
      toast.success('Sócio removido com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao remover sócio:', error);
      toast.error('Erro ao remover sócio');
    },
  });
};