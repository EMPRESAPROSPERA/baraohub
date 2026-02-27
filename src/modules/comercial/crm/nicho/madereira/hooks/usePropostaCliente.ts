/**
 * Hook para gerenciamento de propostas de clientes
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export interface PropostaCliente {
  id: string;
  nome?: string;
  razao_social?: string;
  cpf?: string;
  cnpj?: string;
  email?: string;
  telefone?: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
}

export const usePropostaCliente = (id?: string) => {
  return useQuery({
    queryKey: ['proposta-cliente', id],
    queryFn: async () => {
      return null as PropostaCliente | null;
    },
    enabled: !!id
  });
};

export const usePropostasCliente = (companyId?: string) => {
  return useQuery({
    queryKey: ['propostas-cliente', companyId],
    queryFn: async () => {
      return [] as PropostaCliente[];
    },
    enabled: !!companyId
  });
};

export default usePropostaCliente;
