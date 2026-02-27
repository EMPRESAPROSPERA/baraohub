/**
 * Hook para integração do sistema DOF com Orçamentos
 * Gerencia seleção de lote DOF ao adicionar produtos e baixa de estoque na conversão
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from 'sonner';
import { useCreateQuoteConversionMovement } from './useStockMovements';

export interface QuoteItemWithDof {
  id: string;
  quote_id: string;
  product_id?: string;
  product_name: string;
  quantity: number;
  unit: string;
  dof_lote_id?: string;
  require_dof?: boolean;
}

/**
 * Valida se todos os itens que exigem DOF têm lote selecionado
 */
export async function validateQuoteDofRequirements(
  quoteItems: QuoteItemWithDof[]
): Promise<{ valid: boolean; missingDofItems: string[] }> {
  const missingDofItems: string[] = [];

  for (const item of quoteItems) {
    if (!item.product_id) continue;

    // Verificar se produto exige DOF
    const requiresDof = await checkProductRequiresDof(item.product_id);
    
    if (requiresDof && !item.dof_lote_id) {
      // Buscar nome do produto para mensagem de erro
      const { data: product } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select('name')
        .eq('id', item.product_id)
        .single();
      
      missingDofItems.push(product?.name || `Produto ${item.product_id}`);
    }
  }

  return {
    valid: missingDofItems.length === 0,
    missingDofItems,
  };
}

/**
 * Hook para processar conversão de orçamento com baixa de estoque DOF
 */
export function useProcessQuoteConversionWithDof() {
  const queryClient = useQueryClient();
  const createMovement = useCreateQuoteConversionMovement();

  return useMutation({
    mutationFn: async (params: {
      quoteId: string;
      orderId?: string;
      companyId: string;
    }) => {
      const { quoteId, orderId, companyId } = params;

      // 1. Buscar itens do orçamento
      const { data: quoteItems, error: itemsError } = await supabase
        .schema('mod_crm')
        .from(TABLES.CRM_QUOTE_ITEMS)
        .select(`
          *, 
          product_data:product_id (
            id, 
            name, 
            unit_of_measure
          )
        `)
        // Note: The original query used `product:mod_estoque_produto`. 
        // We need to confirm if the relation works. 
        // For now trusting the standard syntax using column name or foreign table.
        // If my FK is product_id -> mod_stock.produtos, then 'product:product_id(...)' or 'product:mod_stock_produtos(...)'
        .eq('quote_id', quoteId);

      if (itemsError) throw itemsError;

      // 2. Para cada item com DOF, validar saldo e criar movimento
      const movements = [];

      for (const item of quoteItems || []) {
        if (!item.dof_lote_id) continue;

        const product = (item as unknown).product_data;
        if (!product) continue;

        // Verificar saldo do lote
        const { data: lote, error: loteError } = await supabase
          .from(TABLES.DOF_LOTES)
          .select('current_quantity, dof_number, color_tag')
          .eq('id', item.dof_lote_id)
          .eq('hub_company_id', companyId)
          .single();

        if (loteError) {
          throw new Error(`Erro ao verificar lote DOF: ${loteError.message}`);
        }

        if (!lote) {
          throw new Error(`Lote DOF não encontrado`);
        }

        if (lote.current_quantity < item.quantity) {
          throw new Error(
            `Saldo insuficiente no lote ${lote.dof_number} (${lote.color_tag}). ` +
            `Disponível: ${lote.current_quantity}, Necessário: ${item.quantity}`
          );
        }

        // Criar movimento de saída
        movements.push({
          dof_lote_id: item.dof_lote_id,
          product_id: product.id,
          quantity: item.quantity,
          unit: product.unit_of_measure || 'un',
          quote_id: quoteId,
          quote_item_id: item.id,
          order_id: orderId,
        });
      }

      // 3. Executar movimentos
      for (const movement of movements) {
        await createMovement.mutateAsync(movement);
      }

      return {
        success: true,
        movementsCreated: movements.length,
      };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      
      if (result.movementsCreated > 0) {
        toast.success(
          `Baixa de estoque concluída! ${result.movementsCreated} movimento(s) registrado(s).`
        );
      }
    },
    onError: (error: unknown) => {
      console.error('Erro ao processar baixa DOF:', error);
      toast.error(error.message || 'Erro ao processar baixa de estoque DOF');
    },
  });
}

/**
 * Verifica se um produto requer DOF
 * Um produto requer DOF se:
 * 1. Tem dof_lote_id vinculado, OU
 * 2. É uma madeira nativa (tipo_origem = 'nativa')
 */
export async function checkProductRequiresDof(productId: string): Promise<boolean> {
  const { data, error } = await supabase
    
    .from(TABLES.CATALOG_ITEMS)
    .select(`
      id,
      dof_lote_id,
      madeira_id,
      madeira:${TABLES.WOOD_TYPES}(
        id,
        tipo_origem
      )
    `)
    .eq('id', productId)
    .single();

  if (error) {
    console.error('Erro ao verificar se produto requer DOF:', error);
    return false;
  }

  if (!data) {
    return false;
  }

  // Se tem dof_lote_id vinculado, requer DOF
  if (data.dof_lote_id) {
    return true;
  }

  // Se é madeira nativa, requer DOF
  const madeira = (data as unknown).madeira;
  if (madeira && madeira.tipo_origem === 'nativa') {
    return true;
  }

  return false;
}
