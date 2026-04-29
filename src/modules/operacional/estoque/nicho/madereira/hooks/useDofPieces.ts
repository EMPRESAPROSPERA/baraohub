import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const TABLE = 'mod_erp_stock_dof_pieces';

export interface DofPiece {
  id: string;
  hub_company_id: string;
  dof_lote_id: string;
  product_id: string | null;
  length: number;
  width_cm: number | null;
  thickness_cm: number | null;
  quantity: number;
  volume_m3: number;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DofPieceUpsertInput {
  id?: string;
  hub_company_id: string;
  dof_lote_id: string;
  product_id?: string | null;
  length: number;
  width_cm?: number | null;
  thickness_cm?: number | null;
  quantity: number;
  notes?: string | null;
}

const invalidate = (qc: ReturnType<typeof useQueryClient>, loteId: string) => {
  qc.invalidateQueries({ queryKey: ['dof-pieces', loteId] });
  qc.invalidateQueries({ queryKey: ['dof-lotes'] });
  qc.invalidateQueries({ queryKey: ['dof-lote'] });
  qc.invalidateQueries({ queryKey: ['dof-products'] });
};

export function useDofPieces(loteId: string | null | undefined) {
  return useQuery({
    queryKey: ['dof-pieces', loteId],
    enabled: !!loteId,
    queryFn: async (): Promise<DofPiece[]> => {
      const { data, error } = await supabase
        .from(TABLE as any)
        .select('*')
        .eq('dof_lote_id', loteId as string)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as DofPiece[];
    },
  });
}

export function useCreateDofPiece() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: DofPieceUpsertInput) => {
      const { data: userRes } = await supabase.auth.getUser();
      const payload = {
        hub_company_id: input.hub_company_id,
        dof_lote_id: input.dof_lote_id,
        product_id: input.product_id ?? null,
        length: input.length,
        width_cm: input.width_cm ?? null,
        thickness_cm: input.thickness_cm ?? null,
        quantity: input.quantity,
        notes: input.notes ?? null,
        created_by: userRes?.user?.id ?? null,
      };
      const { data, error } = await supabase.from(TABLE as any).insert(payload).select('*').single();
      if (error) throw error;
      return data as DofPiece;
    },
    onSuccess: (row) => {
      invalidate(qc, row.dof_lote_id);
      toast.success('Peça adicionada ao lote.');
    },
    onError: (e: Error) => toast.error(e.message || 'Erro ao adicionar peça.'),
  });
}

export function useUpdateDofPiece() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: DofPieceUpsertInput & { id: string }) => {
      const patch = {
        length: input.length,
        width_cm: input.width_cm ?? null,
        thickness_cm: input.thickness_cm ?? null,
        quantity: input.quantity,
        notes: input.notes ?? null,
        // Zera volume_m3 para forçar o trigger BEFORE UPDATE recalcular
        volume_m3: 0,
      };
      const { data, error } = await supabase
        .from(TABLE as any)
        .update(patch)
        .eq('id', input.id)
        .select('*')
        .single();
      if (error) throw error;
      return data as DofPiece;
    },
    onSuccess: (row) => {
      invalidate(qc, row.dof_lote_id);
      toast.success('Peça atualizada.');
    },
    onError: (e: Error) => toast.error(e.message || 'Erro ao atualizar peça.'),
  });
}

export function useDeleteDofPiece() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; dof_lote_id: string }) => {
      const { error } = await supabase.from(TABLE as any).delete().eq('id', input.id);
      if (error) throw error;
      return input;
    },
    onSuccess: (input) => {
      invalidate(qc, input.dof_lote_id);
      toast.success('Peça removida.');
    },
    onError: (e: Error) => toast.error(e.message || 'Erro ao remover peça.'),
  });
}
