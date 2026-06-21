import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { toast } from 'sonner';
import type { CreateDofLoteInput } from '../types/dof.types';

export interface StockPieceDistribution {
  product_id: string;
  product_name: string;
  length: number;
  width: number;
  thickness: number;
  quantity: number;
  processing_type: string;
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
        scientific_name: data.scientific_name,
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
      if (!data.entry_date) {
        throw new Error('Data de entrada é obrigatória');
      }
      if (!data.dof_file_url?.length) {
        throw new Error('Pelo menos um arquivo do DOF é obrigatório');
      }
      if (!data.nota_fiscal_url?.length) {
        throw new Error('Pelo menos um arquivo da Nota Fiscal é obrigatório');
      }
      if (!data.romaneio_url?.length) {
        throw new Error('Pelo menos um arquivo do Romaneio é obrigatório');
      }
      if (!stockDistribution?.length) {
        throw new Error('Distribua o volume do DOF em produtos do estoque antes de finalizar.');
      }

      // Verificar se DOF já existe
      const { data: existing } = await supabase
        .from(TABLES.DOF_LOTES)
        .select('id')
        .eq('hub_company_id', companyId)
        .eq('dof_number', data.dof_number)
        .maybeSingle();

      if (existing) {
        throw new Error('Já existe uma carga com este número de DOF');
      }

      // Resolver species_id para a tabela mod_estoque_especies_catalogo
      // PRIORIDADE: Sempre usar ID diretamente quando possível para evitar erros de escrita
      // 1. Primeiro verificar se é ID direto de mod_estoque_especies_catalogo
      // 2. Se não, verificar se é ID de mod_estoque_produto_madeira e buscar correspondente
      // 3. Fallback para IDs temporários (estrutura antiga)
      let finalSpeciesId = data.species_id;
      let finalScientificName = data.scientific_name;
      const originalMadeiraId: string | null = null; // Armazenar ID original da madeira para validação de produtos

      if (data.species_id) {
        // 1. Validação Estrita da Espécie (Apenas UUID do Catálogo)
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(data.species_id)) {
          console.error('ID de espécie inválido (não é UUID):', data.species_id);
          throw new Error('A espécie selecionada é inválida. Por favor, selecione uma espécie da lista.');
        }

        // Definir ID final como o ID recebido (já validado como UUID)
        finalSpeciesId = data.species_id;
        console.log('✅ Espécie validada (UUID):', finalSpeciesId);

        // Opcional: Buscar nome científico se não vier no data
        // Isso garante que o banco fique populado corretamente mesmo se o frontend não mandar
        if (!finalScientificName) {
           const { data: speciesInfo } = await supabase
             .from(TABLES.SPECIES_CATALOG)
             .select('scientific_name')
             .eq('id', finalSpeciesId)
             .maybeSingle();
           
           if (speciesInfo?.scientific_name) {
             finalScientificName = speciesInfo.scientific_name;
           }
        }
      } else {
        // Caso não tenha species_id (já validado no início, mas reforçando)
        throw new Error('Espécie é obrigatória');
      }

      // Calcular volume total da distribuição se fornecida
      let volumeDistributed = 0;
      if (stockDistribution && stockDistribution.length > 0) {
        volumeDistributed = stockDistribution.reduce((sum, piece) => {
          const lengthM = piece.length / 100;
          const widthM = piece.width / 100;
          const thicknessM = piece.thickness / 100;
          return sum + (lengthM * widthM * thicknessM * piece.quantity);
        }, 0);

        // Validar que não excede volume do DOF (com tolerância de 10% para erros de arredondamento)
        const tolerance = 0.1; // 10%
        const maxAllowedVolume = data.initial_quantity * (1 + tolerance);
        if (volumeDistributed > maxAllowedVolume) {
          throw new Error(
            `Volume distribuído (${volumeDistributed.toFixed(3)}m³) excede o volume máximo permitido do DOF (${data.initial_quantity.toFixed(3)}m³ + ${(tolerance * 100).toFixed(0)}% de tolerância = ${maxAllowedVolume.toFixed(3)}m³)`
          );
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
        current_quantity: 0, // Será calculado automaticamente pelo trigger após criar as cargas (soma dos volumes das cargas - soma das saídas)
        unit_price: data.unit_price,
        total_price: data.total_price,
        entry_date: data.entry_date,
        notes: data.notes && data.notes.trim() !== '' ? data.notes : null,
        status: 'ativo', // Status será atualizado automaticamente pelo trigger baseado no current_quantity
      };

      console.log('[useCreateDofLote] 📤 Dados para inserção:', insertData);

      const { data: newLote, error } = await supabase
        .from(TABLES.DOF_LOTES)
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
        (enhancedError as unknown).code = error.code;
        (enhancedError as unknown).details = error.details;
        (enhancedError as unknown).hint = error.hint;
        (enhancedError as unknown).originalError = error;
        throw enhancedError;
      }

      // Upload de arquivos se fornecidos
      const fileUploads = [];
      
      // Processar múltiplos arquivos
      if (data.dof_file_url?.length) {
        data.dof_file_url.forEach(url => {
          fileUploads.push({
            dof_lote_id: newLote.id,
            file_type: 'dof',
            file_url: url,
          });
        });
      }
      
      if (data.nota_fiscal_url?.length) {
        data.nota_fiscal_url.forEach(url => {
          fileUploads.push({
            dof_lote_id: newLote.id,
            file_type: 'nota_fiscal',
            file_url: url,
          });
        });
      }
      
      if (data.romaneio_url?.length) {
        data.romaneio_url.forEach(url => {
          fileUploads.push({
            dof_lote_id: newLote.id,
            file_type: 'romaneio',
            file_url: url,
          });
        });
      }

      if (fileUploads.length > 0) {
        const { error: filesError } = await supabase
          .from(TABLES.DOF_FILES)
          .insert(fileUploads);
        
        if (filesError) console.error('Erro ao salvar arquivos:', filesError);
      }

      // 2. Processar distribuição em estoque se fornecida
      if (stockDistribution && stockDistribution.length > 0) {
        // Validar que todos os produtos pertencem à espécie/madeira selecionada
        const productIds = stockDistribution.map(p => p.product_id).filter(Boolean);
        const madeiraIdForValidation = originalMadeiraId || data.species_id;
        
        if (productIds.length > 0 && madeiraIdForValidation && !madeiraIdForValidation.startsWith('wood_essence_')) {
          const { data: products, error: productsError } = await supabase
            .from(TABLES.CATALOG_ITEMS)
            .select('id, name, species_id')
            .in('id', productIds)
            .eq('hub_company_id', companyId);

          if (productsError) {
            console.error('[useCreateDofLote] ❌ Erro ao validar produtos:', productsError);
            throw new Error('Erro ao validar produtos selecionados. Tente novamente.');
          }

          const invalidProducts = products?.filter(p => {
              const productSpeciesId = (p as unknown).species_id; 
              return productSpeciesId !== finalSpeciesId;
          }) || [];

          if (invalidProducts.length > 0) {
            const invalidNames = invalidProducts.map(p => p.name).join(', ');
            throw new Error(`Os seguintes produtos não pertencem à espécie selecionada: ${invalidNames}`);
          }
        }

        const { data: user } = await supabase.auth.getUser();
        
        let profile = null;
        if (user?.user?.id) {
          const { data: profileData, error: profileError } = await supabase
            .from('vw_core_profiles')
            .select('user_id')
            .eq('user_id', user.user.id)
            .maybeSingle();
          profile = profileData;
        }

        // --- INÍCIO AGRUPAMENTO ---
        // Agrupar itens por produto para criar apenas uma Carga DOF por produto
        const itemsByProduct = new Map<string, {
          product_id: string;
          product_name: string;
          total_quantity: number;
          total_volume: number;
          unit_price: number;
          items: StockPieceDistribution[];
        }>();

        let totalVolumeToAdd = 0;

        for (const piece of stockDistribution) {
           // Validar dimensões e quantidade
           if (!piece.length || piece.length <= 0) throw new Error(`Comprimento inválido para ${piece.product_name}`);
           if (!piece.width || piece.width <= 0) throw new Error(`Largura inválida para ${piece.product_name}`);
           if (!piece.thickness || piece.thickness <= 0) throw new Error(`Espessura inválida para ${piece.product_name}`);
           if (!piece.quantity || piece.quantity <= 0) throw new Error(`Quantidade inválida para ${piece.product_name}`);

           const lengthM = piece.length / 100;
           const widthM = piece.width / 100;
           const thicknessM = piece.thickness / 100;
           const pieceVolume = lengthM * widthM * thicknessM * piece.quantity;
           
           totalVolumeToAdd += pieceVolume;

           if (!itemsByProduct.has(piece.product_id)) {
             itemsByProduct.set(piece.product_id, {
               product_id: piece.product_id,
               product_name: piece.product_name,
               total_quantity: 0,
               total_volume: 0,
               unit_price: data.unit_price || 0,
               items: []
             });
           }

           const group = itemsByProduct.get(piece.product_id)!;
           group.total_quantity += piece.quantity;
           group.total_volume += pieceVolume;
           group.items.push(piece);
        }

        // Validar volume total do lote
        const tolerance = Math.max(0.1, data.initial_quantity * 0.1);
        const maxAllowedVolume = data.initial_quantity + tolerance;
        
        if (totalVolumeToAdd > maxAllowedVolume) {
          const excess = totalVolumeToAdd - data.initial_quantity;
          const msg = `Volume excedido! Total: ${totalVolumeToAdd.toFixed(4)}m³, Permitido: ${maxAllowedVolume.toFixed(4)}m³`;
          throw new Error(msg);
        }

        // Iterar sobre os GRUPOS de produtos
        for (const group of itemsByProduct.values()) {
           console.log(`[useCreateDofLote] Processando grupo de produto: ${group.product_name} (Qtd: ${group.total_quantity}, Vol: ${group.total_volume})`);
           
           // 2.1 Criar ou Atualizar Carga DOF (CABEÇALHO DO PRODUTO)
           // Tenta buscar primeiro para evitar duplicidade se houve falha parcial ou retries
           // Mas como estamos criando um NOVO DOF (newLote.id), não deve existir ainda.
           // O bug anterior era tentar criar DUAS vezes para o mesmo product_id no mesmo loop. Agora agrupamos.
           
           const cargaData = {
             dof_lote_id: newLote.id,
             product_id: group.product_id,
             quantity: group.total_quantity, // Quantidade total de peças
             volume_m3: group.total_volume,
             // Não salvamos dimensão específica aqui pois é um agregado. Opcional: salvar média ou null.
             // length: 0, width: 0, thickness: 0, // Deixar null ou zero se o banco exigir
             unit_price: data.unit_price || null,
             total_price: (data.unit_price || 0) * group.total_volume || null,
             remaining_quantity: group.total_quantity, 
             entry_date: data.entry_date,
             hub_company_id: companyId,
             created_by: profile?.user_id || user?.user?.id || null,
           };

           const { data: newCarga, error: cargaError } = await supabase
            .from(TABLES.DOF_CARGAS_ERP)
            .insert(cargaData)
            .select()
            .single();

           if (cargaError) {
             console.error('[useCreateDofLote] ❌ Erro ao criar carga DOF Agrupada:', cargaError);
             throw new Error(`Erro ao registrar carga para ${group.product_name}: ${cargaError.message}`);
           }

           // 2.2 Criar Movimentações Individuais e Atualizar Saldos para cada ITEM do grupo
           for (const piece of group.items) {
             const lengthM = piece.length / 100;
             const widthM = piece.width / 100;
             const thicknessM = piece.thickness / 100;
             const pieceVolume = lengthM * widthM * thicknessM * piece.quantity;

              // Atualizar/Inserir Saldo (Dimension Balance)
              const { data: existingStock } = await supabase
                .from(TABLES.STANDARD_LENGTHS)
                .select('quantity')
                .eq('product_id', piece.product_id)
                .eq('hub_company_id', companyId)
                .eq('length', piece.length)
                .eq('width', piece.width)
                .eq('thickness', piece.thickness)
                .maybeSingle();

              if (existingStock) {
                const { error: balanceUpdateError } = await supabase.from(TABLES.STANDARD_LENGTHS).update({ quantity: (existingStock.quantity || 0) + piece.quantity })
                  .eq('product_id', piece.product_id).eq('hub_company_id', companyId)
                  .eq('length', piece.length).eq('width', piece.width).eq('thickness', piece.thickness);
                if (balanceUpdateError) {
                  console.error('[useCreateDofLote] ❌ Erro ao atualizar saldo dimensional:', balanceUpdateError);
                  throw new Error(`Erro ao atualizar saldo dimensional para ${piece.product_name}: ${balanceUpdateError.message}`);
                }
              } else {
                const { error: balanceInsertError } = await supabase.from(TABLES.STANDARD_LENGTHS).insert({
                  product_id: piece.product_id, hub_company_id: companyId,
                  length: piece.length, width: piece.width, thickness: piece.thickness, quantity: piece.quantity
                });
                if (balanceInsertError) {
                  console.error('[useCreateDofLote] ❌ Erro ao criar saldo dimensional:', balanceInsertError);
                  throw new Error(`Erro ao criar saldo dimensional para ${piece.product_name}: ${balanceInsertError.message}`);
                }
              }

              // Registrar Movimentação
              const movementData = {
                hub_company_id: companyId,
                product_id: piece.product_id,
                user_id: user?.user?.id || null,
                quantity: piece.quantity,
                movement_type: 'entrada',
                reason: `Entrada DOF ${data.dof_number} (Carga Automática)`,
                dof_carga_id: newCarga.id, // Linkar ao cabeçalho criado acima
                created_by: profile?.user_id || user?.user?.id || null,
                // Salvar dimensões específicas na movimentação
                length: piece.length,
                width: piece.width,
                thickness: piece.thickness,
                // Volume realizado para essa movimentação específica
                realized_quantity: pieceVolume,
                unit_price: data.unit_price || null,
                total_amount: pieceVolume * (data.unit_price || 0),
              };

              const { error: movementError } = await supabase.from(TABLES.STOCK_MOVEMENTS).insert(movementData);
              if (movementError) {
                console.error('[useCreateDofLote] ❌ Erro ao criar movimentação DOF:', movementError);
                throw new Error(`Erro ao registrar movimentação de estoque DOF para ${piece.product_name}: ${movementError.message}`);
              }
           }
        }

        // 3. Recalcular saldo do lote
        const { data: cargasData } = await supabase
          .from(TABLES.DOF_CARGAS_ERP)
          .select('volume_m3')
          .eq('dof_lote_id', newLote.id);
        
        const totalCargas = cargasData?.reduce((sum, c) => sum + (c.volume_m3 || 0), 0) || 0;
        
        const { error: updateLoteError } = await supabase.from(TABLES.DOF_LOTES)
           .update({ current_quantity: totalCargas, status: totalCargas > 0 ? 'ativo' : 'encerrado' })
           .eq('id', newLote.id);
        if (updateLoteError) {
          console.error('[useCreateDofLote] ❌ Erro ao recalcular saldo do lote DOF:', updateLoteError);
          throw new Error(`Erro ao atualizar saldo do lote DOF: ${updateLoteError.message}`);
        }
      }

      return newLote;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes', companyId] });
      queryClient.invalidateQueries({ queryKey: ['dof-volumes', companyId] });
      // Invalidar também as queries de movimentações para atualizar a tabela
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['dof-products'] });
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
