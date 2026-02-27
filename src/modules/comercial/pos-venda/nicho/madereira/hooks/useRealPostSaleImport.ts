
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

interface RealPostSaleImportData {
  'Contato principal': string;
  'Produto': string;
  'Telefone'?: string;
  'Email'?: string;
  'CPF/CNPJ'?: string;
  'Cota'?: string;
  'Grupo'?: string;
  'Situação Atual'?: string;
  'Situação Cobrança'?: string;
  'Crédito'?: string;
  'Parcelas Pagas'?: string;
  'Parcelas em Atraso'?: string;
  'Data da Venda'?: string;
  'Contratos'?: string;
  [key: string]: unknown;
}

interface ImportResult {
  success: number;
  errors: number;
  duplicates: number;
  details: Array<{
    client: string;
    status: 'success' | 'error' | 'duplicate';
    message: string;
  }>;
}

const normalizeProduct = (produto: string, grupo: string): string => {
  console.log(`🔍 DEBUGGING: Normalizando produto "${produto}" com grupo "${grupo}"`);
  
  // Se produto está definido e não é vazio, processar primeiro
  if (produto && produto.trim() !== '') {
    const produtoNormalized = produto.toLowerCase().trim();
    
    if (produtoNormalized === 'aut' || produtoNormalized.includes('automóvel') || produtoNormalized.includes('carro')) {
      return 'AUT';
    }
    if (produtoNormalized === 'imo' || produtoNormalized.includes('imóvel') || produtoNormalized.includes('casa')) {
      return 'IMV';
    }
    if (produtoNormalized === 'pes' || produtoNormalized.includes('pessoa')) {
      return 'PES';
    }
    if (produtoNormalized.includes('seguro')) {
      return 'Seguro';
    }
    if (produtoNormalized.includes('saúde') || produtoNormalized.includes('saude') || produtoNormalized.includes('plano')) {
      return 'Plano de Saúde';
    }
  }
  
  // Se produto não está definido ou é inválido, usar o grupo
  if (grupo && grupo.trim() !== '') {
    const grupoNormalized = grupo.toLowerCase().trim();
    
    // Grupos que começam com I0 = IMV (Imóvel)
    if (grupoNormalized.startsWith('i0')) {
      console.log(`✅ GRUPO I0* detectado: ${grupo} → IMV`);
      return 'IMV';
    }
    
    // Grupos que começam com CA = IMV (Casa/Imóvel)
    if (grupoNormalized.startsWith('ca')) {
      console.log(`✅ GRUPO CA* detectado: ${grupo} → IMV`);
      return 'IMV';
    }
    
    // Grupos que começam com AU = AUT (Automóvel)
    if (grupoNormalized.startsWith('au')) {
      console.log(`✅ GRUPO AU* detectado: ${grupo} → AUT`);
      return 'AUT';
    }
    
    // Outros padrões comuns para automóvel
    if (grupoNormalized.includes('auto') || grupoNormalized.includes('carr')) {
      console.log(`✅ GRUPO AUTO/CARR detectado: ${grupo} → AUT`);
      return 'AUT';
    }
    
    // Padrões para pessoa física
    if (grupoNormalized.includes('pes') || grupoNormalized.includes('pf')) {
      console.log(`✅ GRUPO PES/PF detectado: ${grupo} → PES`);
      return 'PES';
    }
  }
  
  // Default: Se não conseguir determinar pelo grupo, assumir AUT (maioria dos casos)
  console.log(`⚠️ Não foi possível determinar produto para: produto="${produto}", grupo="${grupo}" → Assumindo AUT`);
  return 'AUT';
};

const parseDate = (dateStr: string): string | null => {
  if (!dateStr) return null;
  
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return null;
    
    const formatted = date.toISOString().split('T')[0];
    return formatted;
  } catch {
    return null;
  }
};

export const useRealPostSaleImport = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (clients: RealPostSaleImportData[]): Promise<ImportResult> => {
      console.log('🚀 INICIANDO IMPORTAÇÃO CORRIGIDA - 14 CAMPOS');
      console.log(`📊 Total de registros recebidos: ${clients.length}`);
      
      if (!user?.id) {
        throw new Error('❌ Usuário não autenticado');
      }
      
      const result: ImportResult = {
        success: 0,
        errors: 0,
        duplicates: 0,
        details: []
      };

      // Buscar clientes existentes (deve estar vazio após limpeza)
      const { data: existingClients, error: fetchError } = await supabase
        .from('clientes_pos_venda')
        .select('pessoa, grupo, cota')
        .eq('user_id', user.id);

      if (fetchError) {
        console.error('❌ Erro ao buscar clientes existentes:', fetchError);
        throw new Error(`Erro ao buscar clientes existentes: ${fetchError.message}`);
      }

      console.log(`📋 Clientes existentes encontrados: ${existingClients?.length || 0}`);

      const existingSet = new Set(
        existingClients?.map(c => {
          const keys = [];
          if (c.pessoa && c.grupo && c.cota) keys.push(`pessoa-grupo-cota:${c.pessoa?.toLowerCase()}-${c.grupo}-${c.cota}`);
          if (c.grupo && c.cota) keys.push(`grupo-cota:${c.grupo}-${c.cota}`);
          return keys;
        }).flat() || []
      );

      // Processar em lotes menores para melhor controle
      const batchSize = 50;
      const batches = [];
      
      for (let i = 0; i < clients.length; i += batchSize) {
        batches.push(clients.slice(i, i + batchSize));
      }

      console.log(`📦 Processando ${batches.length} lotes de até ${batchSize} registros cada`);

      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const batch = batches[batchIndex];
        const validClients = [];

        console.log(`🔄 Processando lote ${batchIndex + 1}/${batches.length} com ${batch.length} registros`);

        for (const [clientIndex, client] of batch.entries()) {
          const globalIndex = batchIndex * batchSize + clientIndex;
          
          // 🔍 DEBUG DETALHADO - Primeiro registro de cada lote
          if (clientIndex === 0) {
            console.log(`🔍 DEBUG LOTE ${batchIndex + 1} - Objeto client completo:`, client);
            console.log(`🔍 DEBUG LOTE ${batchIndex + 1} - Chaves disponíveis:`, Object.keys(client));
            console.log(`🔍 DEBUG LOTE ${batchIndex + 1} - Valores específicos:`, {
              'Contato principal': client['Contato principal'],
              'Pessoa': client['Pessoa'],
              'Nome': client['Nome'],
              'Cliente': client['Cliente'],
              'Contato': client['Contato'],
              'Titular': client['Titular']
            });
          }
          
          // 🔧 FALLBACK INTELIGENTE para o campo pessoa
          const pessoaCandidates = [
            client['Contato principal']?.toString().trim(),
            client['Pessoa']?.toString().trim(),
            client['Nome']?.toString().trim(),
            client['Cliente']?.toString().trim(),
            client['Contato']?.toString().trim(),
            client['Titular']?.toString().trim()
          ].filter(Boolean);
          
          const pessoa = pessoaCandidates[0] || '';
          
          if (clientIndex === 0) {
            console.log(`🔍 DEBUG LOTE ${batchIndex + 1} - Pessoa encontrada: "${pessoa}" de ${pessoaCandidates.length} candidatos`);
            console.log(`🔍 DEBUG LOTE ${batchIndex + 1} - Candidatos pessoa:`, pessoaCandidates);
          }
          
          const grupo = client['Grupo']?.toString().trim() || '';
          const cota = client['Cota']?.toString().trim() || '';
          const contratos = client['Contratos']?.toString().trim() || '';
          const produtoOriginal = client['Produto']?.toString().trim() || '';
          const telefone = client['Telefone']?.toString().trim() || '';
          const email = client['Email']?.toString().trim() || '';
          const cpfCnpj = client['CPF/CNPJ']?.toString().trim() || '';

          const clientId = pessoa || grupo || cota || contratos || `Cliente-${globalIndex + 1}`;
          
          const clientDetail = {
            client: clientId,
            status: 'error' as 'success' | 'error' | 'duplicate',
            message: ''
          };

          try {
            // Validação de identificadores
            if (!pessoa && !grupo && !cota && !contratos) {
              clientDetail.message = '❌ Registro sem identificadores válidos';
              result.errors++;
              result.details.push(clientDetail);
              continue;
            }

            // Verificar duplicatas
            const duplicateKeys = [];
            if (pessoa && grupo && cota) duplicateKeys.push(`pessoa-grupo-cota:${pessoa.toLowerCase()}-${grupo}-${cota}`);
            if (grupo && cota) duplicateKeys.push(`grupo-cota:${grupo}-${cota}`);

            const isDuplicate = duplicateKeys.some(key => existingSet.has(key));
            
            if (isDuplicate) {
              clientDetail.status = 'duplicate';
              clientDetail.message = '⚠️ Cliente já existe';
              result.duplicates++;
              result.details.push(clientDetail);
              continue;
            }

            // Processar produto com lógica corrigida
            const produto = normalizeProduct(produtoOriginal, grupo);
            const parcelasPagas = Math.max(0, Number(client['Parcelas Pagas']) || 0);
            const parcelasAtraso = Math.max(0, Number(client['Parcelas em Atraso']) || 0);
            const credito = Math.max(0, Number(client['Crédito']) || 0);

            // Preparar dados para inserção
            const clientData = {
              user_id: user.id,
              pessoa: pessoa,
              produto,
              telefone: telefone || null,
              email: email || null,
              cpf_cnpj: cpfCnpj || null,
              cota: cota || null,
              grupo: grupo || null,
              situacao_atual: client['Situação Atual']?.toString().trim() || 'Ativo',
              situacao_cobranca: client['Situação Cobrança']?.toString().trim() || null,
              credito,
              parcelas_pagas: parcelasPagas,
              parcelas_atraso: parcelasAtraso,
              data_venda: parseDate(client['Data da Venda']?.toString()) || null,
              contratos: contratos || null
            };

            validClients.push(clientData);
            
            duplicateKeys.forEach(key => existingSet.add(key));

            clientDetail.status = 'success';
            clientDetail.message = `✅ ${produto} (${produtoOriginal ? 'produto' : 'grupo'}: ${produtoOriginal || grupo})`;
            result.details.push(clientDetail);

            if (globalIndex % 100 === 0) {
              console.log(`📈 Progresso: ${globalIndex + 1}/${clients.length} processados`);
            }

          } catch (error: unknown) {
            console.error(`❌ Erro no processamento do cliente ${globalIndex + 1}:`, error);
            clientDetail.status = 'error';
            clientDetail.message = `❌ Erro de processamento - ${error.message}`;
            result.errors++;
            result.details.push(clientDetail);
          }
        }

        // Inserir lote válido
        if (validClients.length > 0) {
          try {
            console.log(`💾 Inserindo lote ${batchIndex + 1} com ${validClients.length} clientes válidos`);
            
            const { data: insertedData, error: insertError } = await supabase
              .from('clientes_pos_venda')
              .insert(validClients)
              .select('id, pessoa, produto');

            if (insertError) {
              console.error(`❌ Erro na inserção do lote ${batchIndex + 1}:`, insertError);
              throw new Error(`Falha ao inserir lote ${batchIndex + 1}: ${insertError.message}`);
            }

            result.success += validClients.length;
            console.log(`✅ Lote ${batchIndex + 1} inserido com sucesso: ${validClients.length} registros`);

            // Log dos produtos para verificação
            const produtosSummary = validClients.reduce((acc, client) => {
              acc[client.produto] = (acc[client.produto] || 0) + 1;
              return acc;
            }, {} as Record<string, number>);
            console.log(`📊 Produtos no lote ${batchIndex + 1}:`, produtosSummary);

          } catch (error: unknown) {
            console.error(`❌ Exceção durante inserção do lote ${batchIndex + 1}:`, error);
            throw error;
          }
        }

        // Pausa entre lotes para não sobrecarregar
        if (batchIndex < batches.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      console.log('📊 RESULTADO FINAL DA IMPORTAÇÃO CORRIGIDA:', result);
      return result;
    },
    onSuccess: (result) => {
      console.log('🎉 Importação corrigida concluída, invalidando cache...');
      
      queryClient.invalidateQueries({ queryKey: ['post-sale-clients'] });
      queryClient.refetchQueries({ queryKey: ['post-sale-clients'] });
      
      if (result.success > 0 && result.errors === 0 && result.duplicates === 0) {
        toast.success(`🎉 Importação perfeita! ${result.success} clientes importados com produtos corretamente mapeados.`);
      } else if (result.success > 0) {
        toast.success(`📊 Importação concluída: ${result.success} sucessos, ${result.errors} erros, ${result.duplicates} duplicatas!`);
      } else {
        toast.error('❌ Nenhum cliente foi importado. Verifique os dados da planilha.');
      }
    },
    onError: (error) => {
      console.error('❌ Erro geral na importação corrigida:', error);
      toast.error(`🚫 Erro na importação: ${error.message}`);
    },
  });
};
