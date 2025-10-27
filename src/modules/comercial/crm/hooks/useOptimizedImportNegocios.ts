
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { ExcelNegocioData } from './useExcelUploadNegocios';

interface ImportResult {
  success: number;
  errors: number;
  duplicates: number;
  details: string[];
}

export const useOptimizedImportNegocios = () => {
  const [isImporting, setIsImporting] = useState(false);
  const { toast } = useToast();

  const importNegocios = async (
    data: ExcelNegocioData[], 
    funnelId: string
  ): Promise<ImportResult> => {
    setIsImporting(true);
    
    try {
      console.log('🚀 Iniciando importação otimizada de negócios:', data.length);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Primeira fase: Verificar duplicatas apenas em negócios ativos
      const existingNegociosResult = await supabase
        .from('mod_comercial_crm_negocios')
        .select('title, company_id, companies!inner(name, phone)')
        .eq('funnel_id', funnelId)
        .neq('stage', 'lost'); // Só verifica negócios não perdidos

      const existingNegocios = existingNegociosResult.data || [];
      console.log('📊 Negócios existentes encontrados:', existingNegocios.length);

      // Segunda fase: Processar dados em lotes
      const batchSize = 50;
      const batches = [];
      for (let i = 0; i < data.length; i += batchSize) {
        batches.push(data.slice(i, i + batchSize));
      }

      let successCount = 0;
      let errorCount = 0;
      let duplicateCount = 0;
      const details: string[] = [];

      for (const batch of batches) {
        console.log(`📦 Processando lote de ${batch.length} negócios`);
        
        const batchResult = await processBatch(
          batch, 
          funnelId, 
          user.id, 
          existingNegocios
        );
        
        successCount += batchResult.success;
        errorCount += batchResult.errors;
        duplicateCount += batchResult.duplicates;
        details.push(...batchResult.details);
      }

      // Terceira fase: Limpeza de companies órfãs (apenas se necessário)
      if (successCount > 0) {
        await cleanupOrphanCompanies();
      }

      const result: ImportResult = {
        success: successCount,
        errors: errorCount,
        duplicates: duplicateCount,
        details
      };

      toast({
        title: "Importação concluída!",
        description: `${successCount} negócios importados, ${duplicateCount} duplicatas evitadas, ${errorCount} erros.`,
        variant: successCount > 0 ? "default" : "destructive",
      });

      console.log('✅ Importação finalizada:', result);
      return result;

    } catch (error: any) {
      console.error('❌ Erro na importação:', error);
      toast({
        title: "Erro na importação",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsImporting(false);
    }
  };

  const processBatch = async (
    batch: ExcelNegocioData[],
    funnelId: string,
    userId: string,
    existingNegocios: any[]
  ) => {
    let success = 0;
    let errors = 0;
    let duplicates = 0;
    const details: string[] = [];

    for (const negocioData of batch) {
      try {
        // Verificar duplicata
        const isDuplicate = existingNegocios.some(existing => 
          existing.companies?.name?.toLowerCase() === negocioData.NOME_CLIENTE.toLowerCase() &&
          existing.companies?.phone === negocioData.TELEFONE.replace(/\D/g, '')
        );

        if (isDuplicate) {
          duplicates++;
          details.push(`Duplicata evitada: ${negocioData.NOME_CLIENTE}`);
          continue;
        }

        // Criar ou encontrar company
        const { data: company } = await supabase
          .from('mod_comercial_crm_companies')
          .upsert({
            name: negocioData.NOME_CLIENTE,
            phone: negocioData.TELEFONE.replace(/\D/g, ''),
            email: negocioData.EMAIL || null,
            type: 'individual',
            status: 'prospect',
            user_id: userId
          }, {
            onConflict: 'name,phone',
            ignoreDuplicates: false
          })
          .select()
          .single();

        if (!company) throw new Error('Falha ao criar company');

        // Criar negócio
        const { error: negocioError } = await supabase
          .from('mod_comercial_crm_negocios')
          .insert({
            title: `${negocioData.NOME_CLIENTE} - ${negocioData.ETAPA}`,
            description: negocioData.DESCRICAO || null,
            value: negocioData.VALOR || 0,
            stage: negocioData.ETAPA || 'lead',
            priority: negocioData.PRIORIDADE || 'medium',
            estimated_close_date: negocioData.DATA_PREVISTA || null,
            company_id: company.id,
            funnel_id: funnelId,
            created_by: userId,
            assigned_to: userId
          });

        if (negocioError) throw negocioError;
        
        success++;
        
      } catch (error: any) {
        errors++;
        details.push(`Erro em ${negocioData.NOME_CLIENTE}: ${error.message}`);
        console.error(`Erro ao processar ${negocioData.NOME_CLIENTE}:`, error);
      }
    }

    return { success, errors, duplicates, details };
  };

  const cleanupOrphanCompanies = async () => {
    try {
      const { data: result } = await supabase.rpc('cleanup_orphan_companies');
      if (result && result > 0) {
        console.log(`🧹 Limpeza concluída: ${result} companies órfãs removidas`);
      }
    } catch (error) {
      console.warn('Aviso: Falha na limpeza de companies órfãs:', error);
    }
  };

  return {
    importNegocios,
    isImporting
  };
};
