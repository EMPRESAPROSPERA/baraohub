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

export function useAddStockPieces() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: AddStockPiecesInput) => {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('core_profiles')
        .select('user_id')
        .eq('user_id', user?.user?.id)
        .maybeSingle();

      // 1. Buscar lote DOF para validação
      const { data: dofLote, error: loteError } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .select('current_quantity, unit, hub_company_id')
        .eq('id', input.dof_lote_id)
        .single();

      if (loteError) throw loteError;

      // 2. Calcular volume total das peças (em m³)
      const totalVolume = input.pieces.reduce((sum, piece) => {
        const lengthM = piece.length;
        const widthM = (piece.width || 0) / 100; // cm para metros
        const thicknessM = (piece.thickness || 0) / 100; // cm para metros
        const volume = lengthM * widthM * thicknessM * piece.quantity;
        return sum + volume;
      }, 0);

      // 3. Validar volume disponível
      if (totalVolume > dofLote.current_quantity) {
        throw new Error(`Volume total (${totalVolume.toFixed(3)}m³) excede o disponível no lote (${dofLote.current_quantity.toFixed(3)}m³)`);
      }

      // 4. Agrupar peças por comprimento para mod_estoque_produto_comprimento
      const piecesByLength = input.pieces.reduce((acc, piece) => {
        const key = piece.length.toString();
        if (!acc[key]) {
          acc[key] = { length: piece.length, quantity: 0 };
        }
        acc[key].quantity += piece.quantity;
        return acc;
      }, {} as Record<string, { length: number; quantity: number }>);

      // 5. Inserir/atualizar mod_estoque_produto_comprimento
      for (const lengthData of Object.values(piecesByLength)) {
        // Verificar se já existe registro para este produto/comprimento
        const { data: existing } = await supabase
          .from('mod_estoque_produto_comprimento')
          .select('quantity')
          .eq('product_id', input.product_id)
          .eq('hub_company_id', dofLote.hub_company_id)
          .eq('length', lengthData.length)
          .maybeSingle();

        if (existing) {
          // Atualizar quantidade existente
          const { error: updateError } = await supabase
            .from('mod_estoque_produto_comprimento')
            .update({ quantity: existing.quantity + lengthData.quantity })
            .eq('product_id', input.product_id)
            .eq('hub_company_id', dofLote.hub_company_id)
            .eq('length', lengthData.length);

          if (updateError) throw updateError;
        } else {
          // Inserir novo registro
          const { error: insertError } = await supabase
            .from('mod_estoque_produto_comprimento')
            .insert({
              product_id: input.product_id,
              hub_company_id: dofLote.hub_company_id,
              length: lengthData.length,
              quantity: lengthData.quantity,
            });

          if (insertError) throw insertError;
        }
      }

      // 6. Atualizar stock_quantity do produto (soma de todas as peças)
      const totalPieces = input.pieces.reduce((sum, p) => sum + p.quantity, 0);
      
      const { data: product, error: productError } = await supabase
        .from('mod_estoque_produto')
        .select('stock_quantity')
        .eq('id', input.product_id)
        .single();

      if (productError) throw productError;

      const { error: updateProductError } = await supabase
        .from('mod_estoque_produto')
        .update({ stock_quantity: product.stock_quantity + totalPieces })
        .eq('id', input.product_id);

      if (updateProductError) throw updateProductError;

      // 7. Recalcular saldo do lote DOF usando a função (não deduzir manualmente)
      // A lógica correta é: saldo = soma das cargas - soma das saídas
      // Como estamos adicionando peças ao estoque (não criando cargas), não precisamos atualizar o saldo
      // O saldo só muda quando criamos/deletamos cargas ou saídas
      // Mas vamos recalcular para garantir consistência
      const { error: recalcError } = await supabase.rpc('fn_recalculate_dof_lote_current_quantity', {
        p_dof_lote_id: input.dof_lote_id
      });
      
      if (recalcError) {
        console.warn('[useAddStockPieces] ⚠️ Erro ao recalcular saldo (não crítico):', recalcError);
      }

      // 8. Registrar movimentação de saída do lote DOF
      // Tabela correta: mod_estoque_produto_movimentacoes
      const { error: movementError } = await supabase
        .from('mod_estoque_produto_movimentacoes')
        .insert({
          hub_company_id: dofLote.hub_company_id,
          product_id: input.product_id,
          user_id: user?.user?.id || null,
          movement_type: 'saida',
          quantity: Math.round(totalVolume),
          reason: `Lançamento de ${totalPieces} peças no estoque. ${input.notes || ''}`,
          dof_carga_id: null, // Será preenchido se houver relação com carga
        });

      if (movementError) {
        console.warn('[useAddStockPieces] ⚠️ Erro ao criar movimentação (não crítico):', movementError);
        // Não lançar erro, pois as peças já foram lançadas
      }

      return { totalVolume, totalPieces, newStatus };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['dof-lote'] });
      queryClient.invalidateQueries({ queryKey: ['dof-products'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['wood-stock-by-length'] });
      
      toast.success(
        `${data.totalPieces} peças lançadas no estoque com sucesso! Volume: ${data.totalVolume.toFixed(3)}m³`
      );
    },
    onError: (error: Error) => {
      console.error('Erro ao lançar peças:', error);
      toast.error(error.message || 'Erro ao lançar peças no estoque');
    },
  });
}
