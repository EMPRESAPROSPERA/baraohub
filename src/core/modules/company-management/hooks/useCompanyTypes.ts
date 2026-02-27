/**
 * Hook para gerenciar tipos de empresa customizáveis
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { toast } from 'sonner';

export interface CompanyType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  is_system: boolean;
  is_active: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

/**
 * Buscar todos os tipos de empresa ativos
 */
export function useCompanyTypes() {
  return useQuery({
    queryKey: ['company-types'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_hub_company_types')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) throw error;

      return (data || []) as CompanyType[];
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

/**
 * Buscar TODOS os tipos (incluindo inativos) - para admin
 */
export function useAllCompanyTypes() {
  return useQuery({
    queryKey: ['company-types-all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_hub_company_types')
        .select('*')
        .order('is_system', { ascending: false })
        .order('name', { ascending: true });

      if (error) throw error;

      return (data || []) as CompanyType[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Criar novo tipo de empresa
 */
export function useCreateCompanyType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<CompanyType>) => {
      const { error } = await supabase
        .from('core_hub_company_types')
        .insert({
          code: data.code,
          name: data.name,
          description: data.description,
          icon: data.icon,
          color: data.color,
          is_system: false,
          is_active: true,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-types'] });
      queryClient.invalidateQueries({ queryKey: ['company-types-all'] });
      toast.success('Tipo de empresa criado com sucesso!');
    },
    onError: (error: unknown) => {
      console.error('Erro ao criar tipo:', error);
      toast.error(error.message || 'Erro ao criar tipo de empresa');
    },
  });
}

/**
 * Atualizar tipo de empresa
 */
export function useUpdateCompanyType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CompanyType> }) => {
      const { error } = await supabase
        .from('core_hub_company_types')
        .update({
          name: data.name,
          description: data.description,
          icon: data.icon,
          color: data.color,
          is_active: data.is_active,
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-types'] });
      queryClient.invalidateQueries({ queryKey: ['company-types-all'] });
      toast.success('Tipo de empresa atualizado!');
    },
    onError: (error: unknown) => {
      console.error('Erro ao atualizar tipo:', error);
      toast.error(error.message || 'Erro ao atualizar tipo de empresa');
    },
  });
}

/**
 * Deletar tipo de empresa (apenas tipos customizados)
 */
export function useDeleteCompanyType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('core_hub_company_types')
        .delete()
        .eq('id', id)
        .eq('is_system', false); // Proteção: só deleta não-sistema

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-types'] });
      queryClient.invalidateQueries({ queryKey: ['company-types-all'] });
      toast.success('Tipo de empresa deletado!');
    },
    onError: (error: unknown) => {
      console.error('Erro ao deletar tipo:', error);
      toast.error(error.message || 'Erro ao deletar tipo de empresa');
    },
  });
}

