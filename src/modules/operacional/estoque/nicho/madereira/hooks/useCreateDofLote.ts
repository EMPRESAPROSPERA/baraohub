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
      let originalMadeiraId: string | null = null; // Armazenar ID original da madeira para validação de produtos

      if (data.species_id) {
        // 1. PRIMEIRO: Verificar se é ID direto de mod_stock.especies_catalogo (usa ID diretamente)
        const { data: directSpecies, error: directSpeciesError } = await supabase
          
          .from(TABLES.SPECIES_CATALOG)
          .select('id, popular_name, scientific_name, is_global')
          .eq('id', data.species_id)
          .maybeSingle();

        if (directSpeciesError) {
          console.error('[useCreateDofLote] ❌ Erro ao buscar espécie por ID direto:', directSpeciesError);
        }

        if (directSpecies) {
          // É ID direto do catálogo - usar diretamente (sem busca por nome!)
          finalSpeciesId = directSpecies.id;
          finalScientificName = directSpecies.scientific_name || data.scientific_name || null;
          console.log('[useCreateDofLote] ✅ Espécie encontrada por ID direto:', {
            id: finalSpeciesId,
            popular_name: directSpecies.popular_name,
            scientific_name: finalScientificName,
          });
        } else if (data.species_id?.startsWith('wood_essence_')) {
          // 3. FALLBACK: IDs temporários começando com "wood_essence_" (estrutura antiga)
          const essenceName = data.species_id.replace('wood_essence_', '').replace(/_/g, ' ');
          
          // Priorizar espécies da empresa sobre globais
          const { data: existingSpeciesData } = await supabase
            
            .from(TABLES.SPECIES_CATALOG)
            .select('id, popular_name, scientific_name')
            .or(`hub_company_id.eq.${companyId},is_global.eq.true`)
            .ilike('popular_name', essenceName)
            .order('is_global', { ascending: true }) // Priorizar espécies da empresa
            .limit(1);
          
          const existingSpecies = existingSpeciesData?.[0] || null;

          if (existingSpecies) {
            finalSpeciesId = existingSpecies.id;
            finalScientificName = existingSpecies.scientific_name || data.scientific_name || null;
            console.log('[useCreateDofLote] ✅ Espécie encontrada por fallback (wood_essence):', {
              id: finalSpeciesId,
              popular_name: existingSpecies.popular_name,
            });
          } else {
            // Não criar automaticamente - informar ao usuário
            throw new Error(
              `A espécie "${essenceName}" (ID temporário: ${data.species_id}) não está cadastrada no catálogo de espécies. ` +
              `Por favor, cadastre a espécie no catálogo antes de criar o DOF, ou entre em contato com o administrador.`
            );
          }
        } else {
          // 2. SEGUNDO: Verificar se é ID da tabela mod_stock.madeiras
          // Não filtramos por hub_company_id aqui porque o ID é único e a madeira
          // pode ter sido criada em uma empresa diferente mas estar disponível para uso
          const { data: madeira, error: madeiraError } = await supabase
            
            .from(TABLES.MADEIRAS)
            .select('id, nome_popular, nome_cientifico')
            .eq('id', data.species_id)
            .maybeSingle();

          if (madeiraError) {
            console.error('[useCreateDofLote] ❌ Erro ao buscar madeira por ID:', madeiraError);
          }

          if (madeira) {
            // Armazenar ID original da madeira para validação de produtos
            originalMadeiraId = madeira.id;
            
            // Buscar espécie existente em mod_stock.especies_catalogo usando o nome da madeira
            // NOTA: Ainda usa nome porque não há FK direta, mas podemos melhorar isso futuramente
            // Incluir espécies da empresa e espécies globais
            // Usar ilike para busca case-insensitive e permitir variações de espaços
            // Priorizar espécies da empresa sobre globais, então ordenar por is_global ASC
            // Usar limit(1) para evitar erro quando há múltiplas espécies com o mesmo nome
            const { data: existingSpeciesData, error: speciesSearchError } = await supabase
              
              .from(TABLES.SPECIES_CATALOG)
              .select('id, popular_name, scientific_name, is_global')
              .or(`hub_company_id.eq.${companyId},is_global.eq.true`)
              .ilike('popular_name', madeira.nome_popular.trim())
              .order('is_global', { ascending: true }) // Priorizar espécies da empresa (is_global = false)
              .limit(1);
            
            const existingSpecies = existingSpeciesData?.[0] || null;

            if (speciesSearchError) {
              console.error('[useCreateDofLote] ❌ Erro ao buscar espécie no catálogo pelo nome:', {
                error: speciesSearchError,
                nome_popular: madeira.nome_popular,
                madeira_id: madeira.id,
                companyId,
              });
            }

          // Se não encontrou com busca exata, tentar busca mais flexível (sem case sensitive)
          // Também incluir espécies globais (is_global = true)
          let foundSpecies = existingSpecies;
          if (!foundSpecies) {
            // Buscar todas as espécies disponíveis (da empresa + globais)
            const { data: allSpecies, error: allSpeciesError } = await supabase
              
              .from(TABLES.SPECIES_CATALOG)
              .select('id, popular_name, scientific_name, is_global, hub_company_id')
              .or(`hub_company_id.eq.${companyId},is_global.eq.true`);

            if (allSpeciesError) {
              console.error('[useCreateDofLote] ❌ Erro ao buscar todas as espécies:', allSpeciesError);
            }

            // Buscar por correspondência case-insensitive
            foundSpecies = allSpecies?.find(s => 
              s.popular_name?.toLowerCase().trim() === madeira.nome_popular.toLowerCase().trim()
            ) || null;

            if (foundSpecies) {
              console.log('[useCreateDofLote] ✅ Espécie encontrada com busca flexível:', {
                buscado: madeira.nome_popular,
                encontrado: foundSpecies.popular_name,
                is_global: foundSpecies.is_global,
              });
            } else if (allSpecies && allSpecies.length > 0) {
              // Log detalhado para debug - mostrar todas as espécies encontradas
              console.warn('[useCreateDofLote] ⚠️ Espécies disponíveis no catálogo:', {
                total: allSpecies.length,
                especies: allSpecies.map(s => ({
                  id: s.id,
                  popular_name: s.popular_name,
                  is_global: s.is_global,
                })),
                buscando: madeira.nome_popular,
              });
            }
          }

          if (foundSpecies) {
            // Usar espécie existente do catálogo
            finalSpeciesId = foundSpecies.id;
            finalScientificName = foundSpecies.scientific_name || madeira.nome_cientifico;
            console.log('[useCreateDofLote] ✅ Espécie encontrada no catálogo:', {
              id: finalSpeciesId,
              popular_name: foundSpecies.popular_name,
              scientific_name: finalScientificName,
            });
          } else {
            // Log detalhado para debug
            console.error('[useCreateDofLote] ❌ Espécie não encontrada no catálogo:', {
              nome_popular_buscado: madeira.nome_popular,
              nome_cientifico: madeira.nome_cientifico,
              companyId,
              madeira_id: madeira.id,
            });

            // Se não existir no catálogo, informar ao usuário que precisa cadastrar primeiro
            // Não podemos criar automaticamente devido a restrições de RLS
            throw new Error(
              `A espécie "${madeira.nome_popular}" (ID da madeira: ${madeira.id}) não está cadastrada no catálogo de espécies. ` +
              `Por favor, cadastre a espécie no catálogo antes de criar o DOF, ou entre em contato com o administrador.`
            );
          }
        } else {
          // Se não encontrou madeira, assumir que species_id é um ID direto de espécie (última tentativa)
          console.warn('[useCreateDofLote] ⚠️ species_id não corresponde a madeira conhecida, usando como ID direto de espécie:', {
            species_id: data.species_id,
          });
          // Tentar usar como ID direto de espécie (última tentativa)
          finalSpeciesId = data.species_id;
        }
        }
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
          .from(TABLES.DOF_FILES)
          .insert(fileUploads);
        
        if (filesError) console.error('Erro ao salvar arquivos:', filesError);
      }

      // 2. Processar distribuição em estoque se fornecida
      if (stockDistribution && stockDistribution.length > 0) {
        // Validar que todos os produtos pertencem à espécie/madeira selecionada
        // IMPORTANTE: Usar originalMadeiraId se disponível (quando species_id era ID de madeira)
        // Se originalMadeiraId for null mas data.species_id existir, assumir que data.species_id é um ID de madeira
        // (isso pode acontecer se species_id já for um ID de madeira mas não passou pela conversão acima)
        const productIds = stockDistribution.map(p => p.product_id).filter(Boolean);
        // Se não encontramos originalMadeiraId, usar data.species_id como fallback (assumindo que é ID de madeira)
        const madeiraIdForValidation = originalMadeiraId || data.species_id;
        
        if (productIds.length > 0 && madeiraIdForValidation && !madeiraIdForValidation.startsWith('wood_essence_')) {
          const { data: products, error: productsError } = await supabase
            
            .from(TABLES.CATALOG_ITEMS)
            .select('id, name, madeira_id')
            .in('id', productIds)
            .eq('hub_company_id', companyId);

          if (productsError) {
            console.error('[useCreateDofLote] ❌ Erro ao validar produtos:', productsError);
            throw new Error('Erro ao validar produtos selecionados. Tente novamente.');
          }

          // Verificar se todos os produtos pertencem à madeira selecionada (usar ID da madeira, não da espécie)
          const invalidProducts = products?.filter(p => p.madeira_id !== madeiraIdForValidation) || [];
          if (invalidProducts.length > 0) {
            const productNames = invalidProducts.map(p => p.name).join(', ');
            throw new Error(
              `Os seguintes produtos não pertencem à espécie selecionada (madeira_id: ${madeiraIdForValidation}): ${productNames}. ` +
              `Por favor, selecione apenas produtos da espécie escolhida.`
            );
          }
          
          console.log('[useCreateDofLote] ✅ Validação de produtos: todos pertencem à madeira selecionada', {
            madeira_id: madeiraIdForValidation,
            produtos_validados: products?.length || 0,
          });
        }

        const { data: user } = await supabase.auth.getUser();
        
        // Buscar perfil de forma mais segura
        // Nota: core_profiles usa user_id como chave primária, não id
        let profile = null;
        if (user?.user?.id) {
          const { data: profileData, error: profileError } = await supabase
            .from('vw_core_profiles')
            .select('user_id')
            .eq('user_id', user.user.id)
            .maybeSingle();
          
          if (profileError && profileError.code !== 'PGRST116') { // PGRST116 = no rows returned
            console.warn('[useCreateDofLote] ⚠️ Erro ao buscar perfil (não crítico):', profileError);
          } else {
            profile = profileData;
          }
        }

        // Calcular volume total de todas as peças antes de inserir
        let totalVolumeToAdd = 0;
        const volumesByPiece: Array<{ product_name: string; volume: number }> = [];
        
        for (const piece of stockDistribution) {
          // Validar dimensões antes de calcular volume
          if (!piece.length || piece.length <= 0) {
            throw new Error(
              `Comprimento inválido para ${piece.product_name}. ` +
              `O comprimento deve ser maior que zero. Valor informado: ${piece.length}m`
            );
          }
          
          if (!piece.width || piece.width <= 0) {
            throw new Error(
              `Largura inválida para ${piece.product_name}. ` +
              `A largura deve ser maior que zero. Valor informado: ${piece.width}cm`
            );
          }
          
          if (!piece.thickness || piece.thickness <= 0) {
            throw new Error(
              `Espessura inválida para ${piece.product_name}. ` +
              `A espessura deve ser maior que zero. Valor informado: ${piece.thickness}cm`
            );
          }
          
          if (!piece.quantity || piece.quantity <= 0) {
            throw new Error(
              `Quantidade inválida para ${piece.product_name}. ` +
              `A quantidade deve ser maior que zero. Valor informado: ${piece.quantity}`
            );
          }
          
          // Calcular volume por peça
          const lengthM = piece.length;
          const widthM = piece.width / 100;
          const thicknessM = piece.thickness / 100;
          const quantity = piece.quantity;
          
          const pieceVolume = lengthM * widthM * thicknessM * quantity;
          
          volumesByPiece.push({ product_name: piece.product_name, volume: pieceVolume });
          totalVolumeToAdd += pieceVolume;
        }
        
        // Validar se o volume total não excede a quantidade inicial do lote
        // Tolerância de 0.01 m³ ou 0.5% para permitir pequenas diferenças de arredondamento
        const tolerance = Math.max(0.01, data.initial_quantity * 0.005);
        const maxAllowedVolume = data.initial_quantity + tolerance;
        
        if (totalVolumeToAdd > maxAllowedVolume) {
          const excess = totalVolumeToAdd - data.initial_quantity;
          const adjustmentFactor = data.initial_quantity / totalVolumeToAdd;
          const reductionPercent = ((1 - adjustmentFactor) * 100).toFixed(1);
          
          // Criar mensagem principal (título)
          const mainMessage = `Volume excede a quantidade inicial do lote`;
          
          // Criar detalhes (descrição)
          const details = [
            `Volume total: ${totalVolumeToAdd.toFixed(4)} m³`,
            `Quantidade inicial: ${data.initial_quantity.toFixed(4)} m³`,
            `Excesso: ${excess.toFixed(4)} m³`,
            ``,
            `Sugestão: Reduza a quantidade em ${reductionPercent}% ou ajuste as dimensões.`
          ].join('\n');
          
          // Criar objeto de erro com título e detalhes separados
          const error = new Error(mainMessage) as Error & { 
            title: string; 
            details: string;
            excess: number;
            adjustmentFactor: number;
          };
          error.title = mainMessage;
          error.details = details;
          error.excess = excess;
          error.adjustmentFactor = adjustmentFactor;
          
          throw error;
        }
        
        // Agora criar as cargas
        for (const piece of stockDistribution) {
          // Calcular volume por peça (repetir cálculo para garantir consistência)
          const lengthM = piece.length;
          const widthM = piece.width / 100;
          const thicknessM = piece.thickness / 100;
          const quantity = piece.quantity;
          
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
          
          // Validar volume calculado (dupla verificação)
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
            created_by: profile?.user_id || user?.user?.id || null,
          };
          
          console.log('[useCreateDofLote] 📤 Inserindo carga DOF:', cargaData);
          
          const { data: newCarga, error: cargaError } = await supabase
            .from(TABLES.DOF_CARGAS_ERP)
            .insert(cargaData)
            .select()
            .single();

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

          if (!newCarga) {
            throw new Error(`Falha ao criar carga DOF para ${piece.product_name}: nenhum registro retornado`);
          }

          // 2.2. Agrupar por comprimento para mod_stock.comprimentos
          const { data: existingStock } = await supabase
            
            .from(TABLES.COMPRIMENTOS_LEGACY)
            .select('quantity')
            .eq('product_id', piece.product_id)
            .eq('hub_company_id', companyId)
            .eq('length', piece.length)
            .maybeSingle();

          if (existingStock) {
            await supabase
              
              .from(TABLES.COMPRIMENTOS_LEGACY)
              .update({ quantity: existingStock.quantity + piece.quantity })
              .eq('product_id', piece.product_id)
              .eq('hub_company_id', companyId)
              .eq('length', piece.length);
          } else {
            await supabase
              
              .from(TABLES.COMPRIMENTOS_LEGACY)
              .insert({
                product_id: piece.product_id,
                hub_company_id: companyId,
                length: piece.length,
                quantity: piece.quantity,
              });
          }

          // 2.3. Vincular produto ao DOF (atualizar campos dof_lote_id, dof_number, dof_color_tag)
          // NOTA: Estes campos na tabela mod_stock.produtos referenciam o DOF principal do produto.
          // A relação completa entre produtos e DOFs é mantida em mod_erp_stock_dof_cargas.
          // Se o produto já estiver vinculado a outro DOF, este vínculo será sobrescrito.
          const { data: product, error: productFetchError } = await supabase
            
            .from(TABLES.CATALOG_ITEMS)
            .select('stock_quantity, dof_lote_id, dof_number, dof_color_tag, name, sku')
            .eq('id', piece.product_id)
            .maybeSingle();

          if (productFetchError && productFetchError.code !== 'PGRST116') {
            console.error('[useCreateDofLote] ❌ Erro ao buscar produto:', {
              error: productFetchError,
              product_id: piece.product_id,
            });
          }

          if (product) {
            // Verificar se produto já está vinculado a outro DOF
            if (product.dof_lote_id && product.dof_lote_id !== newLote.id) {
              console.warn('[useCreateDofLote] ⚠️ Produto já vinculado a outro DOF:', {
                product_id: piece.product_id,
                product_name: piece.product_name,
                dof_lote_id_anterior: product.dof_lote_id,
                dof_number_anterior: product.dof_number,
                novo_dof_lote_id: newLote.id,
                novo_dof_number: data.dof_number,
              });
            }

            // Atualizar stock_quantity e vincular ao DOF
            const updateData: any = {
              stock_quantity: product.stock_quantity + piece.quantity,
              dof_lote_id: newLote.id,
              dof_number: data.dof_number,
              dof_color_tag: data.color_tag,
            };

            console.log('[useCreateDofLote] 🔗 Vinculando produto ao DOF:', {
              product_id: piece.product_id,
              product_name: piece.product_name,
              dof_lote_id: newLote.id,
              dof_number: data.dof_number,
              dof_color_tag: data.color_tag,
            });

            const { error: productUpdateError } = await supabase
              
              .from(TABLES.CATALOG_ITEMS)
              .update(updateData)
              .eq('id', piece.product_id);

            if (productUpdateError) {
              console.error('[useCreateDofLote] ❌ Erro ao vincular produto ao DOF:', {
                error: productUpdateError,
                product_id: piece.product_id,
                dof_lote_id: newLote.id,
              });
              // Não lançar erro aqui para não interromper o processo, mas logar
              console.warn(`⚠️ Produto ${piece.product_name} não foi vinculado ao DOF, mas a carga foi registrada.`);
            } else {
              console.log('[useCreateDofLote] ✅ Produto vinculado ao DOF com sucesso:', {
                product_id: piece.product_id,
                dof_lote_id: newLote.id,
              });
            }
          } else {
            // Produto não existe - criar produto básico para permitir movimentação
            console.warn('[useCreateDofLote] ⚠️ Produto não encontrado em mod_stock.produtos - criando produto básico:', {
              product_id: piece.product_id,
              product_name: piece.product_name,
            });
            
            // Criar produto básico se não existir
            const { error: createProductError } = await supabase
              
              .from(TABLES.CATALOG_ITEMS)
              .insert({
                id: piece.product_id,
                hub_company_id: companyId,
                name: piece.product_name,
                stock_quantity: 0,
                is_active: true,
                dof_lote_id: newLote.id,
                dof_number: data.dof_number,
                dof_color_tag: data.color_tag,
              })
              .select()
              .single();
            
            if (createProductError) {
              console.error('[useCreateDofLote] ❌ Erro ao criar produto:', {
                error: createProductError,
                product_id: piece.product_id,
                product_name: piece.product_name,
              });
              console.warn(`⚠️ Produto ${piece.product_name} não foi criado. A movimentação pode falhar.`);
            } else {
              console.log('[useCreateDofLote] ✅ Produto criado com sucesso:', {
                product_id: piece.product_id,
                product_name: piece.product_name,
              });
            }
          }

          // 2.4. Registrar movimentação
          // Nota: quantity deve ser um número inteiro (quantidade de peças)
          const movementData = {
            hub_company_id: companyId,
            product_id: piece.product_id,
            user_id: user?.user?.id || null, // Pode ser NULL se não houver usuário
            movement_type: 'entrada',
            quantity: Math.round(piece.quantity), // Garantir que é inteiro
            unit_price: data.unit_price || null,
            total_amount: data.unit_price ? (data.unit_price * Math.round(piece.quantity)) : null,
            reason: 'entrada_dof',
            dof_carga_id: newCarga.id, // Vincular à carga criada
          };

          console.log('[useCreateDofLote] 📝 Criando movimentação:', {
            product_name: piece.product_name,
            movementData,
            companyId,
          });

          const { data: newMovement, error: movementError } = await supabase
            
            .from(TABLES.STOCK_MOVEMENTS)
            .insert(movementData)
            .select()
            .single();

          if (movementError) {
            console.error('[useCreateDofLote] ❌ Erro ao criar movimentação:', {
              error: movementError,
              code: movementError.code,
              message: movementError.message,
              details: movementError.details,
              hint: movementError.hint,
              movementData,
              product_id: piece.product_id,
              product_exists: !!product,
            });
            
            // Se o erro for de foreign key (produto não existe), criar o produto primeiro
            if (movementError.code === '23503' && movementError.message?.includes('product_id')) {
              console.warn('[useCreateDofLote] ⚠️ Produto não existe - tentando criar produto básico:', {
                product_id: piece.product_id,
                product_name: piece.product_name,
              });
              
              // Criar produto básico se não existir
              const { error: createProductError } = await supabase
                
                .from(TABLES.CATALOG_ITEMS)
                .insert({
                  id: piece.product_id,
                  hub_company_id: companyId,
                  name: piece.product_name,
                  stock_quantity: 0,
                  is_active: true,
                })
                .select()
                .single();
              
              if (createProductError) {
                console.error('[useCreateDofLote] ❌ Erro ao criar produto:', createProductError);
              } else {
                // Tentar criar movimentação novamente
                const { data: retryMovement, error: retryError } = await supabase
                  
                  .from(TABLES.STOCK_MOVEMENTS)
                  .insert(movementData)
                  .select()
                  .single();
                
                if (retryError) {
                  console.error('[useCreateDofLote] ❌ Erro ao criar movimentação após criar produto:', retryError);
                } else {
                  console.log('[useCreateDofLote] ✅ Movimentação criada após criar produto:', retryMovement?.id);
                }
              }
            }
            
            // Não lançar erro aqui para não interromper o processo, mas logar
            console.warn(`⚠️ Movimentação não foi criada para ${piece.product_name}, mas a carga foi registrada.`);
          } else {
            console.log('[useCreateDofLote] ✅ Movimentação criada com sucesso:', {
              movement_id: newMovement?.id,
              product_name: piece.product_name,
              quantity: piece.quantity,
            });
          }
        }

        // 3. Recalcular saldo do lote após criar todas as cargas
        // Isso garante que o saldo esteja correto mesmo se o trigger não executar
        console.log('[useCreateDofLote] 🔄 Recalculando saldo do lote DOF:', newLote.id);
        
        // Buscar todas as cargas criadas para calcular o total
        const { data: cargasData, error: cargasFetchError } = await supabase
          .from('mod_erp_stock_dof_cargas')
          .select('volume_m3')
          .eq('dof_lote_id', newLote.id);
        
        if (cargasFetchError) {
          console.error('[useCreateDofLote] ❌ Erro ao buscar cargas para cálculo:', cargasFetchError);
        } else {
          const totalCargas = cargasData?.reduce((sum, c) => sum + (c.volume_m3 || 0), 0) || 0;
          console.log('[useCreateDofLote] 📊 Total de cargas encontradas:', {
            quantidade: cargasData?.length || 0,
            volume_total: totalCargas,
          });
          
          // Atualizar saldo diretamente (mais confiável que RPC)
          const { error: updateError } = await supabase
            .from('mod_erp_stock_dof_lotes')
            .update({ 
              current_quantity: totalCargas,
              status: totalCargas > 0 ? 'ativo' : 'encerrado'
            })
            .eq('id', newLote.id);
          
          if (updateError) {
            console.error('[useCreateDofLote] ❌ Erro ao atualizar saldo:', updateError);
            // Tentar via RPC como fallback
            const { error: recalcError } = await supabase.rpc('fn_recalculate_dof_lote_current_quantity', {
              p_dof_lote_id: newLote.id
            });
            if (recalcError) {
              console.error('[useCreateDofLote] ❌ Erro também no RPC:', recalcError);
            }
          } else {
            console.log('[useCreateDofLote] ✅ Saldo atualizado com sucesso:', {
              lote_id: newLote.id,
              current_quantity: totalCargas,
              cargas_count: cargasData?.length || 0,
            });
          }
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
