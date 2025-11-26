import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { CreateDofLoteInput } from '../types/dof.types';

export interface StockPieceDistribution {
  product_id: string;
  product_name: string;
  length: number;
  width: number;
  thickness: number;
  quantity: number;
}

export interface CreateDofLoteWithDistribution extends CreateDofLoteInput {
  stockDistribution?: StockPieceDistribution[];
}

export function useCreateDofLote(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateDofLoteWithDistribution) => {
      const { stockDistribution, ...data } = input;

      // Verificar se DOF já existe
      const { data: existing } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .select('id')
        .eq('hub_company_id', companyId)
        .eq('dof_number', data.dof_number)
        .maybeSingle();

      if (existing) {
        throw new Error('Já existe uma carga com este número de DOF');
      }

      // Calcular volume total da distribuição se fornecida
      let volumeDistributed = 0;
      if (stockDistribution && stockDistribution.length > 0) {
        volumeDistributed = stockDistribution.reduce((sum, piece) => {
          const lengthM = piece.length;
          const widthM = piece.width / 100;
          const thicknessM = piece.thickness / 100;
          return sum + (lengthM * widthM * thicknessM * piece.quantity);
        }, 0);

        // Validar que não excede volume do DOF
        if (volumeDistributed > data.initial_quantity) {
          throw new Error(`Volume distribuído (${volumeDistributed.toFixed(3)}m³) excede o volume do DOF (${data.initial_quantity}m³)`);
        }
      }

      // 1. Criar DOF
      const { data: newLote, error } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .insert({
          hub_company_id: companyId,
          dof_number: data.dof_number,
          color_tag: data.color_tag,
          species_id: data.species_id,
          scientific_name: data.scientific_name,
          product_type: data.product_processing_type,
          supplier_id: data.supplier_id || null,
          unit: data.unit,
          initial_quantity: data.initial_quantity,
          current_quantity: data.initial_quantity - volumeDistributed, // Deduzir volume distribuído
          unit_price: data.unit_price,
          total_price: data.total_price,
          entry_date: data.entry_date,
          notes: data.notes || null,
          status: volumeDistributed >= data.initial_quantity ? 'encerrado' : 'ativo',
        })
        .select()
        .single();

      if (error) throw error;

      // Upload de arquivos se fornecidos
      const fileUploads = [];
      
      if (data.dof_file_url) {
        fileUploads.push({
          dof_lote_id: newLote.id,
          file_type: 'dof',
          file_url: data.dof_file_url,
        });
      }
      
      if (data.nota_fiscal_url) {
        fileUploads.push({
          dof_lote_id: newLote.id,
          file_type: 'nota_fiscal',
          file_url: data.nota_fiscal_url,
        });
      }
      
      if (data.romaneio_url) {
        fileUploads.push({
          dof_lote_id: newLote.id,
          file_type: 'romaneio',
          file_url: data.romaneio_url,
        });
      }

      if (fileUploads.length > 0) {
        const { error: filesError } = await supabase
          .from('mod_erp_stock_dof_files')
          .insert(fileUploads);
        
        if (filesError) console.error('Erro ao salvar arquivos:', filesError);
      }

      // 2. Processar distribuição em estoque se fornecida
      if (stockDistribution && stockDistribution.length > 0) {
        const { data: profile } = await supabase
          .from('core_profiles')
          .select('id')
          .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
          .single();

        for (const piece of stockDistribution) {
          // Agrupar por comprimento para wood_stock_by_length
          const { data: existingStock } = await supabase
            .from('wood_stock_by_length')
            .select('quantity')
            .eq('product_id', piece.product_id)
            .eq('hub_company_id', companyId)
            .eq('length', piece.length)
            .maybeSingle();

          if (existingStock) {
            await supabase
              .from('wood_stock_by_length')
              .update({ quantity: existingStock.quantity + piece.quantity })
              .eq('product_id', piece.product_id)
              .eq('hub_company_id', companyId)
              .eq('length', piece.length);
          } else {
            await supabase
              .from('wood_stock_by_length')
              .insert({
                product_id: piece.product_id,
                hub_company_id: companyId,
                length: piece.length,
                quantity: piece.quantity,
              });
          }

          // Atualizar stock_quantity do produto
          const { data: product } = await supabase
            .from('products')
            .select('stock_quantity')
            .eq('id', piece.product_id)
            .single();

          if (product) {
            await supabase
              .from('products')
              .update({ stock_quantity: product.stock_quantity + piece.quantity })
              .eq('id', piece.product_id);
          }

          // Registrar movimentação
          const pieceVolume = piece.length * (piece.width / 100) * (piece.thickness / 100) * piece.quantity;
          await supabase
            .from('mod_erp_stock_movements')
            .insert({
              hub_company_id: companyId,
              dof_lote_id: newLote.id,
              product_id: piece.product_id,
              direction: 'saida',
              quantity: pieceVolume,
              unit: 'm3',
              reason: 'ajuste',
              notes: `Entrada de estoque via DOF ${data.dof_number}: ${piece.quantity} peças de ${piece.product_name}`,
              created_by: profile?.id,
            });
        }
      }

      return newLote;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes', companyId] });
      queryClient.invalidateQueries({ queryKey: ['dof-volumes', companyId] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['wood-stock-by-length'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      
      const distributed = variables.stockDistribution?.length || 0;
      if (distributed > 0) {
        toast.success(`Carga DOF registrada e ${distributed} produto(s) adicionado(s) ao estoque!`);
      } else {
        toast.success('Carga DOF registrada com sucesso!');
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao registrar carga DOF');
    },
  });
}
