import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { toast } from 'sonner';
import { TABLES } from '@/core/utils/supabase-tables';
import type { CreateStockMovementInput, StockMovement } from '../types/dof.types';

export function useStockMovements(dofLoteId?: string) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['stock-movements', companyId, dofLoteId],
    queryFn: async () => {
      if (!companyId) throw new Error('Company ID não encontrado');

      // Tabela correta: vw_mod_stock_movements (TABLES.STOCK_MOVEMENTS)
      // A relação com DOF é através de vw_mod_stock_dof_items (dof_carga_id)
      let query = supabase
        .from(TABLES.STOCK_MOVEMENTS)
        .select(`
          id,
          product_id,
          user_id,
          movement_type,
          quantity,
          reason,
          created_at,
          hub_company_id,
          dof_carga_id,
          product_name,
          product_sku,
          product_uom,
          dof_lote_id,
          dof_number,
          dof_color_tag,
          user_email
        `)
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      // Se dofLoteId foi fornecido
      if (dofLoteId) {
          // A view agora tem dof_lote_id achatado, podemos filtrar diretamente!
          query = query.eq('dof_lote_id', dofLoteId);
      }

      const { data, error } = await query;

      if (error) {
        console.error('[useStockMovements] ❌ Erro ao buscar movimentações:', error);
        throw error;
      }

      // Mapear dados da tabela real para o tipo StockMovement esperado
      console.log('[useStockMovements] 📊 Dados recebidos do banco:', {
        total: data?.length || 0,
        dofLoteId,
        companyId,
      });

      // Mapear dados da tabela real para o tipo StockMovement esperado
      const mappedData = (data || []).map((mov: unknown) => {
        return {
          id: mov.id,
          hub_company_id: mov.hub_company_id,
          dof_lote_id: mov.dof_lote_id || null,
          product_id: mov.product_id,
          direction: mov.movement_type === 'entrada' ? 'entrada' : 'saida' as 'entrada' | 'saida',
          quantity: mov.quantity,
          unit: mov.product_uom || 'un',
          movement_date: mov.created_at,
          reason: mov.reason as StockMovement['reason'] || 'ajuste',
          notes: mov.notes || mov.reason,
          created_at: mov.created_at,
          created_by: mov.user_id,
          // Reconstruir objetos aninhados a partir dos dados achatados
          dof_lote: mov.dof_lote_id ? {
            id: mov.dof_lote_id,
            dof_number: mov.dof_number,
            color_tag: mov.dof_color_tag,
          } : undefined,
          product: {
            id: mov.product_id,
            name: mov.product_name || `Produto ${mov.product_id.substring(0, 8)}`,
            sku: mov.product_sku,
          },
        } as StockMovement;
      });

      console.log('[useStockMovements] ✅ Movimentações mapeadas:', {
        total: mappedData.length,
        dofLoteId,
      });

      return mappedData;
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

      const { data: user } = await supabase.auth.getUser();
      
      // Buscar dof_carga_id (dof_item) correspondente ao dof_lote_id e product_id
      let dofCargaId = null;
      if (input.dof_lote_id) {
        const { data: carga, error: cargaError } = await supabase
          .from(TABLES.DOF_CARGAS_ERP)
          .select('id')
          .eq('dof_lote_id', input.dof_lote_id)
          .eq('product_id', input.product_id)
          .maybeSingle(); // Pode não existir se for um produto novo sendo adicionado via movimento?
          
        if (cargaError) {
          console.error('[useCreateStockMovement] Erro ao buscar carga:', cargaError);
        }
        
        if (carga) {
          dofCargaId = carga.id;
        } else {
             console.warn('[useCreateStockMovement] Carga não encontrada para dof_lote_id e product_id:', input.dof_lote_id, input.product_id);
             // Se não encontrar carga, talvez devesse impedir? Ou permitir movimento solto?
             // Por enquanto permitimos mas logamos aviso.
        }
      }

      // 1. Criar movimento
      // Tabela correta: mod_stock.movimentacoes
      const { data: movement, error: movementError } = await supabase
        .from(TABLES.STOCK_MOVEMENTS)
        .insert({
          hub_company_id: companyId,
          product_id: input.product_id,
          user_id: user?.user?.id || null,
          movement_type: input.direction === 'entrada' ? 'entrada' : 'saida',
          quantity: input.quantity,
          reason: input.reason || null,
          dof_carga_id: dofCargaId, // Agora preenchido corretamente
        })
        .select()
        .single();

      if (movementError) throw movementError;

      // 2. Atualizar saldo do lote (Legado, mas mantido para DofLotesTable)
      const { data: lote, error: loteError } = await supabase
        .from(TABLES.DOF_LOTES)
        .select('current_quantity')
        .eq('id', input.dof_lote_id)
        .single();

      if (loteError) throw loteError;

      const newQuantity = input.direction === 'entrada'
        ? Number(lote.current_quantity) + Number(input.quantity)
        : Number(lote.current_quantity) - Number(input.quantity);

      // Atualizar também o saldo da Carga (dof_item) se encontrada
      if (dofCargaId) {
          const { data: cargaAtual } = await supabase
            .from(TABLES.DOF_CARGAS_ERP)
            .select('remaining_quantity')
            .eq('id', dofCargaId)
            .single();
            
          if (cargaAtual) {
              const newCargaQty = input.direction === 'entrada'
                ? Number(cargaAtual.remaining_quantity) + Number(input.quantity)
                : Number(cargaAtual.remaining_quantity) - Number(input.quantity);
              
              await supabase
                .from(TABLES.DOF_CARGAS_ERP)
                .update({ 
                    remaining_quantity: newCargaQty >= 0 ? newCargaQty : 0 
                })
                .eq('id', dofCargaId);
          }
      }

      const { error: updateError } = await supabase
        .from(TABLES.DOF_LOTES)
        .update({
          current_quantity: newQuantity >= 0 ? newQuantity : 0, // Prevent negative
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
    onError: (error: unknown) => {
      console.error('Erro ao criar movimentação:', error);
      toast.error('Erro ao registrar movimentação: ' + error.message);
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
