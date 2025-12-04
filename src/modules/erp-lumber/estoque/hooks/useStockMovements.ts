import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { toast } from 'sonner';
import type { StockMovement, CreateStockMovementInput } from '../types/dof.types';

export function useStockMovements(dofLoteId?: string) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['stock-movements', companyId, dofLoteId],
    queryFn: async () => {
      if (!companyId) throw new Error('Company ID não encontrado');

      let query = supabase
        .from('mod_erp_stock_movements')
        .select(`
          *,
          dof_lote:mod_erp_stock_dof_lotes(*),
          product:mod_estoque_produto(id, name, sku)
        `)
        .eq('hub_company_id', companyId)
        .order('movement_date', { ascending: false });

      if (dofLoteId) {
        query = query.eq('dof_lote_id', dofLoteId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as StockMovement[];
    },
    enabled: !!companyId,
  });
}

export function useCreateStockMovement() {
  const queryClient = useQueryClient();
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useMutation({
    mutationFn: async (input: CreateStockMovementInput) => {
      if (!companyId) throw new Error('Company ID não encontrado');

      const { data: profile } = await supabase
        .from('core_profiles')
        .select('id')
        .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
        .single();

      // 1. Criar movimento
      const { data: movement, error: movementError } = await supabase
        .from('mod_erp_stock_movements')
        .insert({
          hub_company_id: companyId,
          ...input,
          created_by: profile?.id,
        })
        .select()
        .single();

      if (movementError) throw movementError;

      // 2. Atualizar saldo do lote
      const { data: lote, error: loteError } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .select('current_quantity')
        .eq('id', input.dof_lote_id)
        .single();

      if (loteError) throw loteError;

      const newQuantity = input.direction === 'entrada'
        ? lote.current_quantity + input.quantity
        : lote.current_quantity - input.quantity;

      if (newQuantity < 0) {
        throw new Error('Saldo insuficiente no lote DOF');
      }

      const { error: updateError } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .update({
          current_quantity: newQuantity,
          status: newQuantity <= 0 ? 'encerrado' : 'ativo',
        })
        .eq('id', input.dof_lote_id);

      if (updateError) throw updateError;

      return movement;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['dof-lote'] });
      toast.success('Movimentação registrada com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao criar movimentação:', error);
      if (error.message === 'Saldo insuficiente no lote DOF') {
        toast.error('Saldo insuficiente no lote DOF');
      } else {
        toast.error('Erro ao registrar movimentação');
      }
    },
  });
}

/**
 * Cria movimentação de saída quando orçamento é convertido
 */
export function useCreateQuoteConversionMovement() {
  const createMovement = useCreateStockMovement();

  return useMutation({
    mutationFn: async (params: {
      dof_lote_id: string;
      product_id: string;
      quantity: number;
      unit: string;
      quote_id: string;
      quote_item_id: string;
      order_id?: string;
    }) => {
      return createMovement.mutateAsync({
        dof_lote_id: params.dof_lote_id,
        product_id: params.product_id,
        direction: 'saida',
        quantity: params.quantity,
        unit: params.unit,
        reason: 'orcamento_convertido',
        quote_id: params.quote_id,
        quote_item_id: params.quote_item_id,
        order_id: params.order_id,
        notes: 'Saída automática por conversão de orçamento',
      });
    },
  });
}
