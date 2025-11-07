
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { validateStageMapping } from '../utils/stageNormalizer';

interface LeadImportData {
  NOME_CLIENTE: string;
  TELEFONE: string;
  EMAIL?: string;
  VALOR: number;
  ETAPA: string;
  PRIORIDADE: string;
  DATA_PREVISTA?: string;
  DESCRICAO?: string;
}

interface ImportLeadsParams {
  leads: LeadImportData[];
  funnelId: string;
}

interface ImportResult {
  success: number;
  errors: number;
  companiesCreated: number;
  negociosCreated: number;
  companiesFound: number;
  details: Array<{
    lead: string;
    status: 'success' | 'error';
    message: string;
    companyCreated: boolean;
    negocioCreated: boolean;
  }>;
}

export const useLeadImport = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ leads, funnelId }: ImportLeadsParams): Promise<ImportResult> => {
      console.log('🚀 Iniciando importação de leads:', { totalLeads: leads.length, funnelId });
      
      if (!user?.id) {
        throw new Error('Usuário não autenticado');
      }

      if (!funnelId) {
        throw new Error('Funil não selecionado');
      }

      // Validar se o funil existe e pertence ao usuário
      const { data: funnel, error: funnelError } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('id, name, user_id')
        .eq('id', funnelId)
        .eq('user_id', user.id)
        .single();

      if (funnelError || !funnel) {
        console.error('❌ Erro ao validar funil:', funnelError);
        throw new Error(`Funil não encontrado ou sem permissão: ${funnelId}`);
      }

      // Buscar stages válidas do funil
      const { data: funnelStages, error: stagesError } = await supabase
        .from('funnel_stages')
        .select('name')
        .eq('funnel_id', funnelId)
        .eq('is_active', true)
        .order('position');

      if (stagesError) {
        console.error('❌ Erro ao buscar stages do funil:', stagesError);
        throw new Error('Erro ao validar stages do funil');
      }

      const validStages = funnelStages?.map(s => s.name) || [];
      if (validStages.length === 0) {
        throw new Error('Funil não possui stages ativas');
      }

      const fallbackStage = validStages[0];
      console.log('📋 Stages válidas encontradas:', validStages);

      const result: ImportResult = {
        success: 0,
        errors: 0,
        companiesCreated: 0,
        negociosCreated: 0,
        companiesFound: 0,
        details: []
      };

      // Processar leads um por um para melhor controle de erro
      for (const lead of leads) {
        const leadDetail = {
          lead: lead.NOME_CLIENTE,
          status: 'error' as 'success' | 'error',
          message: '',
          companyCreated: false,
          negocioCreated: false
        };

        try {
          console.log(`🔄 Processando lead: ${lead.NOME_CLIENTE}`);

          // 1. Validar e mapear stage
          const stageValidation = validateStageMapping(lead.ETAPA, validStages, fallbackStage);
          const mappedStage = stageValidation.mapping.mapped;

          if (!stageValidation.isValid) {
            console.warn(`⚠️ Stage mapeada com fallback: "${lead.ETAPA}" -> "${mappedStage}"`);
          }

          // 2. Criar ou buscar company
          let companyId: string;
          
          const { data: existingCompany, error: searchError } = await supabase
            .from('mod_comercial_crm_companies')
            .select('id')
            .eq('name', lead.NOME_CLIENTE)
            .maybeSingle();

          if (searchError) {
            console.error('❌ Erro ao buscar company existente:', searchError);
            throw new Error(`Erro ao verificar company: ${searchError.message}`);
          }

          if (existingCompany) {
            companyId = existingCompany.id;
            result.companiesFound++;
            console.log(`✅ Company encontrada: ${lead.NOME_CLIENTE}`);
          } else {
            const { data: newCompany, error: companyError } = await supabase
              .from('mod_comercial_crm_companies')
              .insert([{
                name: lead.NOME_CLIENTE,
                phone: lead.TELEFONE,
                email: lead.EMAIL || null,
                type: 'individual',
                status: 'prospect',
                user_id: user.id
              }])
              .select('id')
              .single();

            if (companyError || !newCompany) {
              console.error('❌ Erro ao criar company:', companyError);
              throw new Error(`Falha ao criar company: ${companyError?.message || 'Erro desconhecido'}`);
            }

            companyId = newCompany.id;
            result.companiesCreated++;
            leadDetail.companyCreated = true;
            console.log(`✅ Company criada: ${lead.NOME_CLIENTE} (${companyId})`);
          }

          // 3. Criar negócio com validações robustas
          const negocioData = {
            title: `Negócio - ${lead.NOME_CLIENTE}`,
            description: lead.DESCRICAO || `Importado via Excel - ${lead.NOME_CLIENTE}`,
            value: lead.VALOR || 0,
            stage: mappedStage,
            priority: lead.PRIORIDADE?.toLowerCase() || 'medium',
            estimated_close_date: lead.DATA_PREVISTA || null,
            company_id: companyId,
            funnel_id: funnelId,
            created_by: user.id,
            assigned_to: user.id
          };

          console.log('📝 Criando negócio com dados validados:', negocioData);

          const { data: newNegocio, error: negocioError } = await supabase
            .from('mod_comercial_crm_negocios')
            .insert([negocioData])
            .select('id')
            .single();

          if (negocioError) {
            console.error('❌ Erro ao criar negócio:', {
              error: negocioError,
              code: negocioError.code,
              message: negocioError.message,
              details: negocioError.details,
              hint: negocioError.hint,
              leadData: negocioData
            });
            
            throw new Error(`Falha ao criar negócio: ${negocioError.message} (${negocioError.code})`);
          }

          if (!newNegocio) {
            throw new Error('Negócio não foi criado - resposta vazia do banco');
          }

          result.negociosCreated++;
          leadDetail.negocioCreated = true;
          leadDetail.status = 'success';
          leadDetail.message = `Company ${leadDetail.companyCreated ? 'criada' : 'encontrada'}, negócio criado na stage "${mappedStage}"`;
          result.success++;

          console.log(`✅ Negócio criado: ${newNegocio.id} para ${lead.NOME_CLIENTE}`);

        } catch (error: any) {
          console.error(`❌ Erro no processamento do lead ${lead.NOME_CLIENTE}:`, error);
          
          leadDetail.status = 'error';
          leadDetail.message = error.message || 'Erro desconhecido';
          result.errors++;
        }

        result.details.push(leadDetail);
      }

      console.log('📊 Resultado final da importação:', result);
      return result;
    },
    onSuccess: (result) => {
      // Invalidar queries para atualizar dados
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['funnel-with-negocios-stages'] });
      
      // Toast baseado nos resultados reais
      if (result.negociosCreated > 0 && result.errors === 0) {
        toast({
          title: "Importação concluída com sucesso!",
          description: `${result.negociosCreated} negócios criados, ${result.companiesCreated} companies criadas, ${result.companiesFound} companies encontradas.`,
        });
      } else if (result.negociosCreated > 0 && result.errors > 0) {
        toast({
          title: "Importação parcial",
          description: `${result.negociosCreated} negócios criados com sucesso, ${result.errors} falharam.`,
          variant: "destructive",
        });
      } else if (result.companiesCreated > 0 || result.companiesFound > 0) {
        toast({
          title: "Falha na criação de negócios",
          description: `${result.companiesCreated + result.companiesFound} companies processadas, mas nenhum negócio foi criado. Verifique os erros.`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Falha na importação",
          description: "Nenhum dado foi importado com sucesso. Verifique os erros detalhados.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      console.error('❌ Erro na importação:', error);
      toast({
        title: "Erro na importação",
        description: error.message || "Erro desconhecido na importação",
        variant: "destructive",
      });
    },
  });
};
