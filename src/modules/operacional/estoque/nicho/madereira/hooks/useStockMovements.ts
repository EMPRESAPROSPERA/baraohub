import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { toast } from 'sonner';
import { TABLES } from '@/core/utils/supabase-tables';
import type { StockMovement, CreateStockMovementInput } from '../types/dof.types';

export function useStockMovements(dofLoteId?: string) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['stock-movements', companyId, dofLoteId],
    queryFn: async () => {
      if (!companyId) throw new Error('Company ID não encontrado');

      // Tabela correta: mod_stock.movimentacoes
      // A relação com DOF é através de mod_erp_stock_dof_cargas (dof_carga_id)
      let query = supabase
        // .schema('mod_stock') - REMOVED
        .from(TABLES.STOCK_MOVEMENTS)
        .select(`
          *,
          product:product_id(id, name, sku),
          carga:mod_erp_stock_dof_cargas!dof_carga_id(
            id,
            dof_lote_id,
            product_id,
            volume_m3,
            quantity,
            dof_lote:mod_erp_stock_dof_lotes(id, dof_number, color_tag)
          )
        `)
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      // Se dofLoteId foi fornecido, filtrar através do join com cargas
      if (dofLoteId) {
        // Buscar IDs das cargas deste DOF primeiro
        const { data: cargas, error: cargasError } = await supabase
          .from('mod_erp_stock_dof_cargas')
          .select('id, product_id, volume_m3')
          .eq('dof_lote_id', dofLoteId)
          .eq('hub_company_id', companyId);
        
        if (cargasError) {
          console.error('[useStockMovements] ❌ Erro ao buscar cargas:', cargasError);
        }
        
        const cargaIds = cargas?.map(c => c.id) || [];
        
        console.log('[useStockMovements] 🔍 Cargas encontradas:', {
          dofLoteId,
          companyId,
          cargas_count: cargas?.length || 0,
          cargaIds,
          cargas: cargas?.map(c => ({ id: c.id, product_id: c.product_id, volume: c.volume_m3 })),
        });
        
        if (cargaIds.length > 0) {
          // Filtrar movimentações que têm dof_carga_id nas cargas deste DOF
          query = query.in('dof_carga_id', cargaIds);
        } else {
          // Se não há cargas, retornar array vazio
          console.warn('[useStockMovements] ⚠️ Nenhuma carga encontrada para o DOF:', dofLoteId);
          return [];
        }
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
        query_has_filter: !!dofLoteId,
        sample: data?.[0] ? {
          id: data[0].id,
          movement_type: data[0].movement_type,
          reason: data[0].reason,
          dof_carga_id: data[0].dof_carga_id,
          product_id: data[0].product_id,
          quantity: data[0].quantity,
          carga: data[0].carga ? {
            id: data[0].carga.id,
            dof_lote_id: data[0].carga.dof_lote_id,
          } : null,
        } : null,
        all_movements: data?.map(m => ({
          id: m.id,
          movement_type: m.movement_type,
          reason: m.reason,
          dof_carga_id: m.dof_carga_id,
          product_id: m.product_id,
        })),
      });

      // Mapear dados da tabela real para o tipo StockMovement esperado
      const mappedData = (data || []).map((mov: any) => {
        // Se dofLoteId foi fornecido, já filtramos no banco, mas verificar novamente por segurança
        if (dofLoteId && mov.carga?.dof_lote_id !== dofLoteId) {
          return null;
        }

        return {
          id: mov.id,
          hub_company_id: mov.hub_company_id,
          dof_lote_id: mov.carga?.dof_lote_id || null,
          product_id: mov.product_id,
          direction: mov.movement_type === 'entrada' ? 'entrada' : 'saida' as 'entrada' | 'saida',
          quantity: mov.quantity,
          unit: mov.unit || 'un', // Usar unit do produto se disponível, senão 'un'
          movement_date: mov.created_at,
          reason: mov.reason as StockMovement['reason'] || 'ajuste',
          notes: mov.notes || mov.reason, // Usar notes se disponível, senão reason
          created_at: mov.created_at,
          created_by: mov.user_id,
          dof_lote: mov.carga?.dof_lote ? {
            id: mov.carga.dof_lote.id,
            dof_number: mov.carga.dof_lote.dof_number,
            color_tag: mov.carga.dof_lote.color_tag,
          } : undefined,
          product: mov.product ? {
            id: mov.product.id,
            name: mov.product.name,
            sku: mov.product.sku,
          } : mov.product_id ? {
            id: mov.product_id,
            name: `Produto ${mov.product_id.substring(0, 8)}`,
            sku: null,
          } : undefined,
        } as StockMovement;
      }).filter((mov): mov is StockMovement => mov !== null);

      console.log('[useStockMovements] ✅ Movimentações mapeadas:', {
        total: mappedData.length,
        dofLoteId,
        movements: mappedData.map(m => ({
          id: m.id,
          product: m.product?.name,
          direction: m.direction,
          reason: m.reason,
          quantity: m.quantity,
          dof_carga_id: m.dof_lote_id,
        })),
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
      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('user_id')
        .eq('user_id', user?.user?.id)
        .maybeSingle();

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
          dof_carga_id: null, // Será preenchido se houver relação com carga através de dof_lote_id
        })
        .select()
        .single();

      if (movementError) throw movementError;

      // 2. Atualizar saldo do lote
      const { data: lote, error: loteError } = await supabase
        .from(TABLES.DOF_LOTES)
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
        .from(TABLES.DOF_LOTES)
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
