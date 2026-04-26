import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { toast } from 'sonner';

export function useDeleteDofLote(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      console.log('[useDeleteDofLote] 🗑️ Iniciando exclusão do DOF:', id);

      // 1. Buscar todas as cargas do DOF antes de deletar
      // PostgREST não infere FK entre views (vw_mod_stock_dof_items ↔ vw_mod_stock_catalog_items),
      // então buscamos as cargas e hidratamos os produtos em uma segunda query.
      const { data: cargasRaw, error: cargasError } = await supabase
        .from(TABLES.DOF_CARGAS_ERP)
        .select('id, product_id, quantity, volume_m3, length, width, thickness')
        .eq('dof_lote_id', id)
        .eq('hub_company_id', companyId);

      if (cargasError) {
        console.error('[useDeleteDofLote] ❌ Erro ao buscar cargas:', cargasError);
        throw new Error('Erro ao buscar cargas do DOF: ' + cargasError.message);
      }

      const productIds = Array.from(
        new Set((cargasRaw || []).map((c: any) => c.product_id).filter(Boolean))
      );
      const productsMap = new Map<string, { id: string; stock_quantity: number; name: string }>();
      if (productIds.length > 0) {
        const { data: products } = await supabase
          .from(TABLES.CATALOG_ITEMS_WRITABLE)
          .select('id, stock_quantity, name')
          .in('id', productIds as string[])
          .eq('hub_company_id', companyId);
        for (const p of products || []) {
          productsMap.set((p as any).id, {
            id: (p as any).id,
            stock_quantity: (p as any).stock_quantity || 0,
            name: (p as any).name,
          });
        }
      }

      const cargas = (cargasRaw || []).map((c: any) => ({
        ...c,
        product: c.product_id ? productsMap.get(c.product_id) : null,
      }));

      console.log('[useDeleteDofLote] 📦 Cargas encontradas:', cargas.length);

      // 2. Reverter movimentações de estoque para cada carga
      if (cargas.length > 0) {
        for (const carga of cargas) {
          const product = carga.product as any;
          if (!product || !product.id) {
            console.warn('[useDeleteDofLote] ⚠️ Produto não encontrado para carga:', carga.id);
            continue;
          }

          // 2.1. Reverter stock_quantity do produto
          const newStockQuantity = Math.max(0, (product.stock_quantity || 0) - (carga.quantity || 0));
          
          const { error: productUpdateError } = await supabase
            
            .from(TABLES.CATALOG_ITEMS_WRITABLE)
            .update({
              stock_quantity: newStockQuantity,
            })
            .eq('id', product.id)
            .eq('hub_company_id', companyId);

          if (productUpdateError) {
            console.error('[useDeleteDofLote] ❌ Erro ao reverter stock_quantity:', {
              product_id: product.id,
              product_name: product.name,
              error: productUpdateError,
            });
            // Continuar mesmo com erro, mas logar
          } else {
            console.log('[useDeleteDofLote] ✅ Stock revertido:', {
              product_id: product.id,
              product_name: product.name,
              quantidade_removida: carga.quantity,
              stock_anterior: product.stock_quantity,
              stock_novo: newStockQuantity,
            });
          }

          // 2.2. Buscar e reverter mod_stock.product_dimension_balances
          // Nova lógica: Usar dimensões exatas se disponíveis (Gravadas na tabela dof_items)
          const hasDimensions = carga.length && carga.quantity > 0;
          
          if (hasDimensions) {
            // Lógica precisa (Padrão Ouro)
            console.log('[useDeleteDofLote] 🎯 Revertendo estoque com dimensões exatas:', {
              product_id: product.id,
              length: carga.length,
              width: carga.width,
              thickness: carga.thickness,
              quantity: carga.quantity,
            });

            // Buscar entrada exata
            const { data: exactBalance } = await supabase
              .from(TABLES.STANDARD_LENGTHS)
              .select('id, quantity')
              .eq('product_id', product.id)
              .eq('hub_company_id', companyId)
              .eq('length', carga.length)
              .eq('width', carga.width || 0) // Handle potential nulls safely
              .eq('thickness', carga.thickness || 0)
              .maybeSingle();

            if (exactBalance) {
               const newQuantity = Math.max(0, exactBalance.quantity - carga.quantity);
               if (newQuantity > 0) {
                 await supabase
                   .from(TABLES.STANDARD_LENGTHS)
                   .update({ quantity: newQuantity })
                   .eq('id', exactBalance.id);
               } else {
                 await supabase
                   .from(TABLES.STANDARD_LENGTHS)
                   .delete()
                   .eq('id', exactBalance.id);
               }
            } else {
               console.warn('[useDeleteDofLote] ⚠️ Saldo exato não encontrado para estorno:', {
                 product_id: product.id,
                 dimensions: `${carga.length}x${carga.width}x${carga.thickness}`
               });
            }
          } else {
            // Fallback (Lógica Legada) - Remove de qualquer comprimento disponível
            console.warn('[useDeleteDofLote] ⚠️ Carga legado sem dimensões. Aplicando estorno heurístico.');
            const { data: allLengths } = await supabase
              .from(TABLES.STANDARD_LENGTHS)
              .select('length, width, thickness, quantity')
              .eq('product_id', product.id)
              .eq('hub_company_id', companyId)
              .order('quantity', { ascending: false });

            if (allLengths && allLengths.length > 0) {
              let quantityToRevert = carga.quantity;
              
              for (const lengthEntry of allLengths) {
                if (quantityToRevert <= 0) break;
                
                // Match fuzzy para legado (apenas comprimento se width/thickness for undefined no legacy)
                
                if (lengthEntry.quantity >= quantityToRevert) {
                  const newLengthQuantity = Math.max(0, lengthEntry.quantity - quantityToRevert);
                  
                  if (newLengthQuantity > 0) {
                    await supabase
                      .from(TABLES.STANDARD_LENGTHS)
                      .update({ quantity: newLengthQuantity })
                      .eq('product_id', product.id)
                      .eq('hub_company_id', companyId)
                      .eq('length', lengthEntry.length)
                      .is('width', lengthEntry.width || null) // Handle variable dimensions in legacy
                      .is('thickness', lengthEntry.thickness || null);
                  } else {
                    await supabase
                      .from(TABLES.STANDARD_LENGTHS)
                      .delete()
                      .eq('product_id', product.id)
                      .eq('hub_company_id', companyId)
                      .eq('length', lengthEntry.length)
                      .is('width', lengthEntry.width || null) 
                      .is('thickness', lengthEntry.thickness || null);
                  }
                  
                  quantityToRevert = 0; 
                  break;
                } else if (lengthEntry.quantity > 0) {
                   // Parcial
                   quantityToRevert -= lengthEntry.quantity;
                   await supabase
                      .from(TABLES.STANDARD_LENGTHS)
                      .delete()
                      .eq('product_id', product.id)
                      .eq('hub_company_id', companyId)
                      .eq('length', lengthEntry.length)
                      .is('width', lengthEntry.width || null) 
                      .is('thickness', lengthEntry.thickness || null);
                }
              }
            }
          }

          // 2.3. Deletar movimentações de entrada vinculadas à carga
          const { error: movementDeleteError } = await supabase
            
            .from(TABLES.STOCK_MOVEMENTS)
            .delete()
            .eq('dof_carga_id', carga.id)
            .eq('movement_type', 'entrada');

          if (movementDeleteError) {
            console.error('[useDeleteDofLote] ❌ Erro ao deletar movimentações:', {
              carga_id: carga.id,
              error: movementDeleteError,
            });
            // Continuar mesmo com erro
          } else {
            console.log('[useDeleteDofLote] ✅ Movimentações deletadas para carga:', carga.id);
          }
        }
      }

      // 3. Excluir o DOF (isso vai excluir em cascata:
      //    - mod_erp_stock_dof_cargas (CASCADE)
      //    - mod_erp_stock_dof_files (CASCADE)
      //    - mod_erp_stock_dof_saidas (CASCADE através de cargas)
      //    E vai limpar (SET NULL):
      //    - mod_stock.produtos.dof_lote_id (já limpo acima, mas SET NULL garante)
      //    - mod_stock.movimentacoes.dof_carga_id (SET NULL)
      //    - mod_comercial_orcamentos_itens.dof_lote_id (SET NULL)
      //    - mod_logistics.deliveries.dof_lote_id (SET NULL)
      //    - mod_production.orders.dof_lote_id (SET NULL)
      const { error } = await supabase
        .from(TABLES.DOF_LOTES)
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId);

      if (error) {
        console.error('[useDeleteDofLote] ❌ Erro ao excluir DOF:', error);
        throw error;
      }

      console.log('[useDeleteDofLote] ✅ DOF excluído com sucesso:', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      toast.success('DOF excluído com sucesso!');
    },
    onError: (error: Error) => {
      console.error('[useDeleteDofLote] ❌ Erro ao excluir DOF:', error);
      toast.error(error.message || 'Erro ao excluir DOF');
    },
  });
}
