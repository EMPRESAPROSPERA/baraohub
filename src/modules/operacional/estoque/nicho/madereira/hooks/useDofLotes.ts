import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { toast } from 'sonner';
import type { DofLote, CreateDofLoteInput, DofLoteFilters } from '../types/dof.types';

export function useDofLotes(filters?: DofLoteFilters) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['dof-lotes', companyId, filters],
    queryFn: async () => {
      if (!companyId) throw new Error('Company ID não encontrado');

      // Primeiro, tentar query simples sem joins para verificar se os dados aparecem
      let query = supabase
        .from('mod_erp_stock_dof_lotes')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('entry_date', { ascending: false });

      // Aplicar filtros
      if (filters?.color_tag) {
        query = query.eq('color_tag', filters.color_tag);
      }
      if (filters?.status) {
        query = query.eq('status', filters.status);
      }
      if (filters?.wood_species) {
        query = query.eq('wood_species', filters.wood_species);
      }
      if (filters?.product_id) {
        query = query.eq('product_id', filters.product_id);
      }
      if (filters?.supplier_id) {
        query = query.eq('supplier_id', filters.supplier_id);
      }
      if (filters?.date_from) {
        query = query.gte('entry_date', filters.date_from);
      }
      if (filters?.date_to) {
        query = query.lte('entry_date', filters.date_to);
      }
      if (filters?.search) {
        query = query.or(`dof_number.ilike.%${filters.search}%,wood_species.ilike.%${filters.search}%,notes.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;

      if (error) {
        console.error('[useDofLotes] ❌ Erro ao buscar lotes DOF:', {
          error,
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
          companyId
        });
        throw error;
      }

      console.log('[useDofLotes] ✅ Lotes DOF encontrados:', {
        count: data?.length || 0,
        companyId,
        firstLote: data?.[0] ? {
          id: data[0].id,
          dof_number: data[0].dof_number,
          color_tag: data[0].color_tag
        } : null
      });

      return data as DofLote[];
    },
    enabled: !!companyId,
  });
}

export function useDofLote(id: string) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['dof-lote', id, companyId],
    queryFn: async () => {
      if (!companyId) throw new Error('Company ID não encontrado');

      const { data, error } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .select(`
          *,
          supplier:suppliers(id, name),
          product:mod_estoque_produto(id, name, sku),
          mod_erp_wood_species:mod_estoque_especies_catalogo(id, popular_name, scientific_name)
        `)
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error) throw error;
      return data as DofLote;
    },
    enabled: !!companyId && !!id,
  });
}

export function useActiveDofLotesByProduct(productId?: string) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['dof-lotes-active', companyId, productId],
    queryFn: async () => {
      if (!companyId) throw new Error('Company ID não encontrado');
      if (!productId) return [];

      const { data, error } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('product_id', productId)
        .eq('status', 'ativo')
        .gt('current_quantity', 0)
        .order('entry_date', { ascending: true });

      if (error) throw error;
      return data as DofLote[];
    },
    enabled: !!companyId && !!productId,
  });
}

export function useCreateDofLote() {
  const queryClient = useQueryClient();
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useMutation({
    mutationFn: async (input: CreateDofLoteInput) => {
      if (!companyId) throw new Error('Company ID não encontrado');

      const { data: profile } = await supabase
        .from('core_profiles')
        .select('id')
        .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
        .single();

      // 1. Criar o lote DOF
      const { data: lote, error: loteError } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .insert({
          hub_company_id: companyId,
          ...input,
          current_quantity: input.initial_quantity,
          created_by: profile?.id,
        })
        .select()
        .single();

      if (loteError) throw loteError;

      // 2. Criar movimento de entrada
      const { error: movementError } = await supabase
        .from('mod_erp_stock_movements')
        .insert({
          hub_company_id: companyId,
          dof_lote_id: lote.id,
          product_id: input.product_id,
          direction: 'entrada',
          quantity: input.initial_quantity,
          unit: input.unit,
          reason: 'compra',
          notes: `Entrada inicial do lote DOF ${input.dof_number}`,
          created_by: profile?.id,
        });

      if (movementError) throw movementError;

      return lote;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      toast.success('Lote DOF registrado com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao criar lote DOF:', error);
      if (error.code === '23505') {
        toast.error('Já existe um lote com este número de DOF');
      } else {
        toast.error('Erro ao registrar lote DOF');
      }
    },
  });
}

export function useUpdateDofLote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<DofLote> }) => {
      const { data, error } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['dof-lote'] });
      toast.success('Lote DOF atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao atualizar lote DOF:', error);
      toast.error('Erro ao atualizar lote DOF');
    },
  });
}

export function useBlockDofLote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .update({ status: 'bloqueado' })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      toast.success('Lote DOF bloqueado');
    },
    onError: (error) => {
      console.error('Erro ao bloquear lote DOF:', error);
      toast.error('Erro ao bloquear lote DOF');
    },
  });
}
