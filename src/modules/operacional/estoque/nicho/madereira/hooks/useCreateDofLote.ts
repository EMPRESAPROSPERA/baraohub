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

      // Validar dados obrigatórios
      console.log('[useCreateDofLote] 📋 Validando dados recebidos:', {
        dof_number: data.dof_number,
        color_tag: data.color_tag,
        species_id: data.species_id,
        product_processing_type: data.product_processing_type,
        initial_quantity: data.initial_quantity,
        unit_price: data.unit_price,
        total_price: data.total_price,
        entry_date: data.entry_date,
        dof_file_url: data.dof_file_url,
        nota_fiscal_url: data.nota_fiscal_url,
        romaneio_url: data.romaneio_url,
      });

      if (!data.dof_number?.trim()) {
        throw new Error('Número do DOF é obrigatório');
      }
      if (!data.color_tag) {
        throw new Error('Cor de identificação é obrigatória');
      }
      if (!data.species_id) {
        throw new Error('Espécie é obrigatória');
      }
      if (!data.product_processing_type) {
        throw new Error('Tipo de processamento é obrigatório');
      }
      if (!data.entry_date) {
        throw new Error('Data de entrada é obrigatória');
      }
      if (!data.dof_file_url?.trim()) {
        throw new Error('Arquivo DOF é obrigatório');
      }
      if (!data.nota_fiscal_url?.trim()) {
        throw new Error('Nota Fiscal é obrigatória');
      }
      if (!data.romaneio_url?.trim()) {
        throw new Error('Romaneio é obrigatório');
      }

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

      // Resolver species_id para a tabela mod_estoque_especies_catalogo
      // Pode vir de duas fontes:
      // 1. ID da tabela mod_estoque_produto_madeira (nova estrutura)
      // 2. ID da tabela mod_estoque_especies_catalogo (estrutura antiga)
      // 3. ID temporário começando com "wood_essence_" (fallback)
      let finalSpeciesId = data.species_id;
      let finalScientificName = data.scientific_name;

      if (data.species_id) {
        // Verificar se é ID da tabela mod_estoque_produto_madeira
        const { data: madeira } = await supabase
          .from('mod_estoque_produto_madeira')
          .select('id, nome_popular, nome_cientifico')
          .eq('id', data.species_id)
          .eq('hub_company_id', companyId)
          .maybeSingle();

        if (madeira) {
          // Buscar ou criar espécie correspondente em mod_estoque_especies_catalogo
          const { data: existingSpecies } = await supabase
            .from('mod_estoque_especies_catalogo')
            .select('id, scientific_name')
            .eq('hub_company_id', companyId)
            .eq('popular_name', madeira.nome_popular)
            .maybeSingle();

          if (existingSpecies) {
            finalSpeciesId = existingSpecies.id;
            finalScientificName = existingSpecies.scientific_name || madeira.nome_cientifico;
          } else {
            // Criar nova espécie no mod_estoque_especies_catalogo
            const { data: newSpecies, error: speciesError } = await supabase
              .from('mod_estoque_especies_catalogo')
              .insert({
                hub_company_id: companyId,
                popular_name: madeira.nome_popular,
                scientific_name: madeira.nome_cientifico,
                is_global: false,
              })
              .select()
              .single();

            if (speciesError) {
              console.error('Erro ao criar espécie:', speciesError);
              throw new Error(`Erro ao cadastrar espécie ${madeira.nome_popular}. Tente novamente.`);
            }

            finalSpeciesId = newSpecies.id;
            finalScientificName = newSpecies.scientific_name;
          }
        } else if (data.species_id?.startsWith('wood_essence_')) {
          // Fallback para IDs temporários (estrutura antiga)
          const essenceName = data.species_id.replace('wood_essence_', '').replace(/_/g, ' ');
          
          const { data: existingSpecies } = await supabase
            .from('mod_estoque_especies_catalogo')
            .select('id')
            .eq('hub_company_id', companyId)
            .ilike('popular_name', essenceName)
            .maybeSingle();

          if (existingSpecies) {
            finalSpeciesId = existingSpecies.id;
          } else {
            const { data: newSpecies, error: speciesError } = await supabase
              .from('mod_estoque_especies_catalogo')
              .insert({
                hub_company_id: companyId,
                popular_name: essenceName,
                scientific_name: null,
                is_global: false,
              })
              .select()
              .single();

            if (speciesError) {
              console.error('Erro ao criar espécie:', speciesError);
              throw new Error(`Erro ao cadastrar espécie ${essenceName}. Tente novamente.`);
            }

            finalSpeciesId = newSpecies.id;
          }
        }
        // Se não for nenhum dos casos acima, assume que já é um ID válido de mod_estoque_especies_catalogo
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
      const insertData = {
        hub_company_id: companyId,
        dof_number: data.dof_number,
        color_tag: data.color_tag,
        species_id: finalSpeciesId,
        scientific_name: finalScientificName || data.scientific_name || null,
        // Nota: product_type não existe na tabela, usar associated_product_type se necessário
        // product_type: data.product_processing_type, // REMOVIDO - campo não existe na tabela
        supplier_id: data.supplier_id && data.supplier_id.trim() !== '' ? data.supplier_id : null,
        unit: data.unit,
        initial_quantity: data.initial_quantity,
        current_quantity: data.initial_quantity - volumeDistributed, // Deduzir volume distribuído
        unit_price: data.unit_price,
        total_price: data.total_price,
        entry_date: data.entry_date,
        notes: data.notes && data.notes.trim() !== '' ? data.notes : null,
        status: volumeDistributed >= data.initial_quantity ? 'encerrado' : 'ativo',
      };

      console.log('[useCreateDofLote] 📤 Dados para inserção:', insertData);

      const { data: newLote, error } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('[useCreateDofLote] ❌ Erro ao inserir DOF:', {
          error,
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
          insertData
        });
        
        // Criar mensagem de erro mais descritiva
        let errorMessage = error.message || 'Erro ao criar DOF';
        if (error.code === '23505') {
          errorMessage = 'Já existe uma carga com este número de DOF';
        } else if (error.code === '23503') {
          errorMessage = 'Erro de referência: verifique se a espécie, fornecedor ou outros dados relacionados estão corretos';
        } else if (error.details) {
          errorMessage = `${errorMessage}: ${error.details}`;
        } else if (error.hint) {
          errorMessage = `${errorMessage}. ${error.hint}`;
        }
        
        const enhancedError = new Error(errorMessage);
        (enhancedError as any).code = error.code;
        (enhancedError as any).details = error.details;
        (enhancedError as any).hint = error.hint;
        (enhancedError as any).originalError = error;
        throw enhancedError;
      }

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
        const { data: user } = await supabase.auth.getUser();
        
        // Buscar perfil de forma mais segura
        let profile = null;
        if (user?.user?.id) {
          const { data: profileData, error: profileError } = await supabase
            .from('core_profiles')
            .select('id')
            .eq('user_id', user.user.id)
            .maybeSingle();
          
          if (profileError && profileError.code !== 'PGRST116') { // PGRST116 = no rows returned
            console.warn('[useCreateDofLote] ⚠️ Erro ao buscar perfil (não crítico):', profileError);
          } else {
            profile = profileData;
          }
        }

        for (const piece of stockDistribution) {
          // Calcular volume por peça
          const lengthM = piece.length || 0;
          const widthM = (piece.width || 0) / 100;
          const thicknessM = (piece.thickness || 0) / 100;
          const quantity = piece.quantity || 0;
          
          const pieceVolume = lengthM * widthM * thicknessM * quantity;
          
          console.log('[useCreateDofLote] 📦 Calculando volume para peça:', {
            product_name: piece.product_name,
            length: lengthM,
            width: piece.width,
            thickness: piece.thickness,
            quantity,
            pieceVolume,
            calculation: `${lengthM} * ${widthM} * ${thicknessM} * ${quantity} = ${pieceVolume}`
          });
          
          // Validar volume antes de inserir
          if (pieceVolume <= 0) {
            throw new Error(
              `Volume inválido para ${piece.product_name}: ${pieceVolume.toFixed(4)}m³. ` +
              `Verifique se comprimento (${lengthM}m), largura (${piece.width}cm), ` +
              `espessura (${piece.thickness}cm) e quantidade (${quantity}) estão corretos.`
            );
          }
          
          // 2.1. Criar registro em mod_erp_stock_dof_cargas (NOVO - Rastreabilidade)
          const cargaData = {
            dof_lote_id: newLote.id,
            product_id: piece.product_id,
            quantity: quantity,
            volume_m3: pieceVolume,
            unit_price: data.unit_price || null,
            total_price: (data.unit_price || 0) * quantity || null,
            remaining_quantity: quantity, // Inicialmente, toda quantidade está disponível
            entry_date: data.entry_date,
            hub_company_id: companyId,
            created_by: user?.user?.id || null,
          };
          
          console.log('[useCreateDofLote] 📤 Inserindo carga DOF:', cargaData);
          
          const { error: cargaError } = await supabase
            .from('mod_erp_stock_dof_cargas')
            .insert(cargaData);

          if (cargaError) {
            console.error('[useCreateDofLote] ❌ Erro ao criar carga DOF:', {
              error: cargaError,
              code: cargaError.code,
              message: cargaError.message,
              details: cargaError.details,
              hint: cargaError.hint,
              cargaData
            });
            
            let errorMessage = `Erro ao registrar carga DOF para ${piece.product_name}`;
            if (cargaError.code === '23514') {
              errorMessage = `Volume inválido para ${piece.product_name}. Verifique se as dimensões estão corretas (comprimento, largura, espessura e quantidade devem ser maiores que zero).`;
            } else if (cargaError.message) {
              errorMessage = `${errorMessage}: ${cargaError.message}`;
            }
            
            throw new Error(errorMessage);
          }

          // 2.2. Agrupar por comprimento para mod_estoque_produto_comprimento
          const { data: existingStock } = await supabase
            .from('mod_estoque_produto_comprimento')
            .select('quantity')
            .eq('product_id', piece.product_id)
            .eq('hub_company_id', companyId)
            .eq('length', piece.length)
            .maybeSingle();

          if (existingStock) {
            await supabase
              .from('mod_estoque_produto_comprimento')
              .update({ quantity: existingStock.quantity + piece.quantity })
              .eq('product_id', piece.product_id)
              .eq('hub_company_id', companyId)
              .eq('length', piece.length);
          } else {
            await supabase
              .from('mod_estoque_produto_comprimento')
              .insert({
                product_id: piece.product_id,
                hub_company_id: companyId,
                length: piece.length,
                quantity: piece.quantity,
              });
          }

          // 2.3. Atualizar stock_quantity do produto
          const { data: product } = await supabase
            .from('mod_estoque_produto')
            .select('stock_quantity')
            .eq('id', piece.product_id)
            .single();

          if (product) {
            await supabase
              .from('mod_estoque_produto')
              .update({ stock_quantity: product.stock_quantity + piece.quantity })
              .eq('id', piece.product_id);
          }

          // 2.4. Registrar movimentação
          await supabase
            .from('mod_estoque_produto_movimentacoes')
            .insert({
              hub_company_id: companyId,
              product_id: piece.product_id,
              movement_type: 'entrada',
              type: 'entrada',
              quantity: piece.quantity,
              unit: 'peças',
              unit_price: data.unit_price,
              total_amount: (data.unit_price || 0) * piece.quantity,
              reason: 'entrada_dof',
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
      queryClient.invalidateQueries({ queryKey: ['dof-cargas', companyId] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['wood-stock-by-length'] });
      queryClient.invalidateQueries({ queryKey: ['mod-estoque-produto-comprimento'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['v-stock-by-dof', companyId] });
      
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
