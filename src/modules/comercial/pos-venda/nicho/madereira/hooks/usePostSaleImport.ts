
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

interface PostSaleImportData {
  'Contato principal': string;
  'Produto': string;
  'Etapa do lead'?: string;
  'Data Criada'?: string;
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

const normalizeProduct = (produto: string): string => {
  if (!produto || produto.trim() === '') return 'Não definido';
  
  const normalized = produto.toLowerCase().trim();
  
  // Mapeamento para produtos válidos
  if (normalized.includes('aut') || normalized.includes('automóvel')) return 'AUT';
  if (normalized.includes('imo') || normalized.includes('imóvel')) return 'IMO';
  if (normalized.includes('mot') || normalized.includes('moto')) return 'MOT';
  if (normalized.includes('pes') || normalized.includes('pessoa')) return 'PES';
  if (normalized.includes('seguro')) return 'Seguro';
  if (normalized.includes('saúde') || normalized.includes('saude') || normalized.includes('plano')) return 'Plano de Saúde';
  
  return 'Não definido';
};

const parseDate = (dateStr: string): string | null => {
  if (!dateStr) return null;
  
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return null;
    
    return date.toISOString().split('T')[0]; // Formato YYYY-MM-DD
  } catch {
    return null;
  }
};

export const usePostSaleImport = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (clients: PostSaleImportData[]): Promise<ImportResult> => {
      console.log('🚀 Iniciando importação de clientes pós-venda:', { totalClients: clients.length });
      
      if (!user?.id) {
        throw new Error('Usuário não autenticado');
      }

      const result: ImportResult = {
        success: 0,
        errors: 0,
        duplicates: 0,
        details: []
      };

      // Buscar clientes existentes para verificar duplicatas
      const { data: existingClients } = await supabase
        .from('clientes_pos_venda')
        .select('pessoa')
        .eq('user_id', user.id);

      const existingSet = new Set(
        existingClients?.map(c => c.pessoa?.toLowerCase()) || []
      );

      // Processar cada cliente
      for (const client of clients) {
        const clientDetail = {
          client: client['Contato principal'],
          status: 'error' as 'success' | 'error' | 'duplicate',
          message: ''
        };

        try {
          const pessoa = client['Contato principal']?.trim();

          // Validações obrigatórias
          if (!pessoa) {
            clientDetail.message = 'Nome da pessoa é obrigatório';
            result.errors++;
            result.details.push(clientDetail);
            continue;
          }

          // Verificar duplicata
          if (existingSet.has(pessoa.toLowerCase())) {
            clientDetail.status = 'duplicate';
            clientDetail.message = 'Cliente já existe';
            result.duplicates++;
            result.details.push(clientDetail);
            continue;
          }

          // Processar produto
          const produto = normalizeProduct(client['Produto']);

          // Preparar dados para inserção
          const clientData = {
            user_id: user.id,
            pessoa,
            produto,
            situacao_atual: 'Ativo',
            data_venda: parseDate(client['Data Criada']) || null,
            credito: 0,
            parcelas_pagas: 0,
            parcelas_atraso: 0
          };

          // Inserir no banco
          const { error } = await supabase
            .from('clientes_pos_venda')
            .insert([clientData]);

          if (error) {
            console.error('❌ Erro ao inserir cliente:', error);
            throw new Error(`Falha ao inserir cliente: ${error.message}`);
          }

          // Adicionar à lista de existentes
          existingSet.add(pessoa.toLowerCase());

          clientDetail.status = 'success';
          clientDetail.message = `Cliente importado com produto "${produto}"`;
          result.success++;

          console.log(`✅ Cliente importado: ${pessoa}`);

        } catch (error: unknown) {
          console.error(`❌ Erro no processamento do cliente ${client['Contato principal']}:`, error);
          
          clientDetail.status = 'error';
          clientDetail.message = error.message || 'Erro desconhecido';
          result.errors++;
        }

        result.details.push(clientDetail);
      }

      console.log('📊 Resultado final da importação:', result);
      return result;
    },
    onSuccess: (result) => {
      // Invalidar queries para atualizar dados
      queryClient.invalidateQueries({ queryKey: ['post-sale-clients'] });
      
      // Toast baseado nos resultados
      if (result.success > 0 && result.errors === 0 && result.duplicates === 0) {
        toast.success(`Importação concluída! ${result.success} clientes importados.`);
      } else if (result.success > 0) {
        toast.success(
          `Importação parcial: ${result.success} importados, ${result.duplicates} duplicatas, ${result.errors} erros.`
        );
      } else {
        toast.error('Nenhum cliente foi importado. Verifique os dados da planilha.');
      }
    },
    onError: (error) => {
      console.error('❌ Erro na importação:', error);
      toast.error(`Erro na importação: ${error.message}`);
    },
  });
};
