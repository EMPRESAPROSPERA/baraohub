import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export function useDeleteDofLote(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      console.log('[useDeleteDofLote] 🗑️ Iniciando exclusão do DOF:', id);

      // 1. Buscar todas as cargas do DOF antes de deletar
      const { data: cargas, error: cargasError } = await supabase
        .from('mod_erp_stock_dof_cargas')
        .select(`
          id,
          product_id,
          quantity,
          volume_m3,
          product:product_id(
            id,
            stock_quantity,
            name
          )
        `)
        .eq('dof_lote_id', id)
        .eq('hub_company_id', companyId);

      if (cargasError) {
        console.error('[useDeleteDofLote] ❌ Erro ao buscar cargas:', cargasError);
        throw new Error('Erro ao buscar cargas do DOF: ' + cargasError.message);
      }

      console.log('[useDeleteDofLote] 📦 Cargas encontradas:', cargas?.length || 0);

      // 2. Reverter movimentações de estoque para cada carga
      if (cargas && cargas.length > 0) {
        for (const carga of cargas) {
          const product = carga.product as any;
          if (!product || !product.id) {
            console.warn('[useDeleteDofLote] ⚠️ Produto não encontrado para carga:', carga.id);
            continue;
          }

          // 2.1. Reverter stock_quantity do produto
          const newStockQuantity = Math.max(0, (product.stock_quantity || 0) - (carga.quantity || 0));
          
          const { error: productUpdateError } = await supabase
            .schema('mod_stock')
            .from('produtos')
            .update({
              stock_quantity: newStockQuantity,
              dof_lote_id: null,
              dof_number: null,
              dof_color_tag: null,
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

          // 2.2. Buscar e reverter mod_stock.comprimentos
          // Como não temos o comprimento armazenado na carga, vamos buscar todas as entradas
          // e reverter da entrada que tem quantidade suficiente (ou proporcionalmente)
          const { data: allLengths } = await supabase
            .schema('mod_stock')
            .from('comprimentos')
            .select('length, quantity')
            .eq('product_id', product.id)
            .eq('hub_company_id', companyId)
            .order('quantity', { ascending: false });

          if (allLengths && allLengths.length > 0) {
            // Tentar encontrar uma entrada com quantidade exata ou suficiente
            let quantityToRevert = carga.quantity;
            
            for (const lengthEntry of allLengths) {
              if (quantityToRevert <= 0) break;
              
              if (lengthEntry.quantity >= quantityToRevert) {
                // Esta entrada tem quantidade suficiente, reverter dela
                const newLengthQuantity = Math.max(0, lengthEntry.quantity - quantityToRevert);
                
                if (newLengthQuantity > 0) {
                  await supabase
                    .schema('mod_stock')
                    .from('comprimentos')
                    .update({ quantity: newLengthQuantity })
                    .eq('product_id', product.id)
                    .eq('hub_company_id', companyId)
                    .eq('length', lengthEntry.length);
                } else {
                  // Se a quantidade ficar zero ou negativa, deletar o registro
                  await supabase
                    .schema('mod_stock')
                    .from('comprimentos')
                    .delete()
                    .eq('product_id', product.id)
                    .eq('hub_company_id', companyId)
                    .eq('length', lengthEntry.length);
                }
                
                quantityToRevert = 0; // Tudo revertido
                break;
              } else if (lengthEntry.quantity > 0) {
                // Esta entrada tem alguma quantidade, reverter parcialmente
                quantityToRevert -= lengthEntry.quantity;
                
                // Deletar esta entrada (quantidade toda revertida)
                await supabase
                  .schema('mod_stock')
                  .from('comprimentos')
                  .delete()
                  .eq('product_id', product.id)
                  .eq('hub_company_id', companyId)
                  .eq('length', lengthEntry.length);
              }
            }
            
            // Se ainda há quantidade para reverter, logar aviso
            if (quantityToRevert > 0) {
              console.warn('[useDeleteDofLote] ⚠️ Não foi possível reverter toda a quantidade de comprimento:', {
                product_id: product.id,
                product_name: product.name,
                quantidade_restante: quantityToRevert,
                quantidade_total_carga: carga.quantity,
              });
            }
          }

          // 2.3. Deletar movimentações de entrada vinculadas à carga
          const { error: movementDeleteError } = await supabase
            .schema('mod_stock')
            .from('movimentacoes')
            .delete()
            .eq('dof_carga_id', carga.id)
            .eq('movement_type', 'entrada')
            .eq('reason', 'entrada_dof');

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
        .from('mod_erp_stock_dof_lotes')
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
