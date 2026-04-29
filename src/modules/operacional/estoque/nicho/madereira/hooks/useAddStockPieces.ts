import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { StockPiece } from '../types/dof.types';

interface AddStockPiecesInput {
  dof_lote_id: string;
  product_id: string;
  pieces: StockPiece[];
  notes?: string;
}

const TABLE_PIECES = 'mod_erp_stock_dof_pieces';

export function useAddStockPieces() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: AddStockPiecesInput) => {
      const { data: userRes } = await supabase.auth.getUser();
      const userId = userRes?.user?.id ?? null;

      // 1. Buscar lote DOF (saldo + company)
      const { data: dofLote, error: loteError } = await supabase
        .from('vw_mod_stock_dof_lotes' as any)
        .select('current_quantity, hub_company_id')
        .eq('id', input.dof_lote_id)
        .single();

      if (loteError) throw loteError;
      if (!dofLote) throw new Error('Lote DOF não encontrado.');

      // 2. Calcular volume total das peças (m³) p/ validar saldo
      const totalVolume = input.pieces.reduce((sum, piece) => {
        const lengthM = piece.length || 0;
        const widthM = (piece.width || 0) / 100;
        const thicknessM = (piece.thickness || 0) / 100;
        return sum + lengthM * widthM * thicknessM * (piece.quantity || 0);
      }, 0);

      const totalPieces = input.pieces.reduce((sum, p) => sum + (p.quantity || 0), 0);

      if (totalVolume > Number(dofLote.current_quantity)) {
        throw new Error(
          `Volume total (${totalVolume.toFixed(3)}m³) excede o saldo do lote (${Number(
            dofLote.current_quantity,
          ).toFixed(3)}m³).`,
        );
      }

      // 3. Gravar uma linha por peça na tabela granular
      // O trigger BEFORE INSERT calcula volume_m3; o AFTER trigger
      // recalcula current_quantity do lote DOF automaticamente.
      const rows = input.pieces.map((p) => ({
        hub_company_id: (dofLote as any).hub_company_id,
        dof_lote_id: input.dof_lote_id,
        product_id: input.product_id,
        length: p.length,
        width_cm: p.width ?? null,
        thickness_cm: p.thickness ?? null,
        quantity: p.quantity,
        notes: input.notes ?? null,
        created_by: userId,
      }));

      const { error: insertError } = await supabase.from(TABLE_PIECES as any).insert(rows);
      if (insertError) throw insertError;

      return { totalVolume, totalPieces };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['dof-lote'] });
      queryClient.invalidateQueries({ queryKey: ['dof-products'] });
      queryClient.invalidateQueries({ queryKey: ['dof-pieces'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['wood-stock-by-length'] });

      toast.success(
        `${data.totalPieces} peças lançadas. Volume: ${data.totalVolume.toFixed(3)} m³`,
      );
    },
    onError: (error: Error) => {
      console.error('Erro ao lançar peças:', error);
      toast.error(error.message || 'Erro ao lançar peças no estoque');
    },
  });
}
