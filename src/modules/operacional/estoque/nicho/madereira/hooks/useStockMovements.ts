/**
 * Hook para gerenciamento de movimentações de estoque
 *
 * MIGRADO: Supabase direto (5 tabelas DOF) → API Backend (/stock/movements)
 * Padrão API-First — ver: docs/architecture/API-FIRST-PATTERN.md
 *
 * A lógica de side-effects DOF (atualizar dof_lotes, dof_cargas_erp, etc.)
 * é agora responsabilidade do backend, simplificando o frontend.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { toast } from 'sonner';
import type { CreateStockMovementInput, StockMovement } from '../types/dof.types';

export function useStockMovements(dofLoteId?: string) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['stock-movements', companyId, dofLoteId],
    queryFn: async () => {
      if (!companyId) throw new Error('Company ID não encontrado');

      const params: Record<string, unknown> = { companyId };
      if (dofLoteId) params.dofLoteId = dofLoteId;

      const { data } = await api.get('/stock/movements', { params });

      const items = Array.isArray(data) ? data : (data?.items || []);

      // Map the backend response to the StockMovement shape expected by components
      return items.map((mov: Record<string, unknown>) => ({
        id: mov.id,
        hub_company_id: mov.hub_company_id,
        dof_lote_id: mov.dof_lote_id || null,
        product_id: mov.product_id,
        direction: mov.movement_type === 'entrada' ? 'entrada' : 'saida' as 'entrada' | 'saida',
        quantity: mov.quantity,
        unit: mov.unit || mov.product_uom || 'un',
        movement_date: mov.created_at,
        reason: (mov.reason as StockMovement['reason']) || 'ajuste',
        notes: mov.notes || mov.reason,
        created_at: mov.created_at,
        created_by: mov.user_id,
        dof_lote: mov.dof_lote_id ? {
          id: mov.dof_lote_id,
          dof_number: mov.dof_number,
          color_tag: mov.dof_color_tag,
        } : undefined,
        product: {
          id: mov.product_id,
          name: (mov.product_name as string) || `Produto ${(mov.product_id as string)?.substring(0, 8)}`,
          sku: mov.product_sku,
        },
      })) as StockMovement[];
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

      // The backend handles all DOF side-effects (updating dof_lotes,
      // dof_cargas_erp balances) internally. The frontend just sends the movement.
      const { data } = await api.post('/stock/movements', {
        hub_company_id: companyId,
        product_id: input.product_id,
        movement_type: input.direction === 'entrada' ? 'entrada' : 'saida',
        quantity: input.quantity,
        reason: input.reason || null,
        dof_lote_id: input.dof_lote_id || null,
        quote_id: input.quote_id || null,
        quote_item_id: input.quote_item_id || null,
        order_id: input.order_id || null,
        notes: input.notes || null,
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['dof-lote'] });
      toast.success('Movimentação registrada com sucesso!');
    },
    onError: (error: unknown) => {
      const err = error as Error;
      console.error('[useCreateStockMovement] Erro:', err);
      toast.error('Erro ao registrar movimentação: ' + (err.message || 'Erro desconhecido'));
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
