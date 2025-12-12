
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface ConvertLeadsToNegociosParams {
  leadIds: string[];
  funnelId: string;
  targetStage?: string;
}

export const useConvertLeadsToNegocios = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ leadIds, funnelId, targetStage = 'lead' }: ConvertLeadsToNegociosParams) => {
      console.log('🔄 Convertendo leads para negócios:', { leadIds, funnelId, targetStage });
      
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      // Buscar os leads selecionados
      const { data: leads, error: leadsError } = await supabase
        .from('mod_comercial_vendas_imported_leads')
        .select('*')
        .in('id', leadIds)
        .eq('user_id', user.id);

      if (leadsError) {
        console.error('❌ Erro ao buscar leads:', leadsError);
        throw leadsError;
      }

      if (!leads || leads.length === 0) {
        throw new Error('Nenhum lead encontrado para conversão');
      }

      console.log('📋 Leads encontrados para conversão:', leads.length);

      // Converter cada lead para negócio
      const negociosToInsert = leads.map(lead => ({
        title: `${lead.nome} - ${lead.produto}`,
        description: `Lead importado: ${lead.obs || ''}`,
        stage: targetStage,
        priority: 'medium' as const,
        funnel_id: funnelId,
        created_by: user.id,
        assigned_to: user.id,
        value: 0, // Valor inicial padrão
        company_id: null, // Será criado depois se necessário
      }));

      // Inserir negócios
      const { data: negocios, error: negociosError } = await supabase
        .from('mod_comercial_crm_negocios')
        .insert(negociosToInsert)
        .select();

      if (negociosError) {
        console.error('❌ Erro ao criar negócios:', negociosError);
        throw negociosError;
      }

      console.log('✅ Negócios criados:', negocios?.length);

      // Criar companies para os leads (se tiverem informações)
      const companiesToCreate = leads
        .filter(lead => lead.nome && lead.telefone)
        .map(lead => ({
          name: lead.nome,
          phone: lead.telefone,
          type: 'individual' as const,
          status: 'prospect' as const,
          tags: [lead.produto, lead.estado, lead.cidade].filter(Boolean)
        }));

      if (companiesToCreate.length > 0) {
        const companiesWithUserId = companiesToCreate.map(company => ({
          ...company,
          user_id: user.id
        }));

        const { data: companies, error: companiesError } = await supabase
          .from('mod_comercial_crm_companies')
          .insert(companiesWithUserId)
          .select();

        if (companiesError) {
          console.warn('⚠️ Erro ao criar empresas (não crítico):', companiesError);
        } else {
          console.log('✅ Empresas criadas:', companies?.length);
          
          // Atualizar negócios com company_id
          if (companies && negocios) {
            for (let i = 0; i < Math.min(companies.length, negocios.length); i++) {
              await supabase
                .from('mod_comercial_crm_negocios')
                .update({ company_id: companies[i].id })
                .eq('id', negocios[i].id);
            }
          }
        }
      }

      // Marcar leads como processados (opcional - poderia adicionar um campo status)
      await supabase
        .from('mod_comercial_vendas_imported_leads')
        .update({ status: 'convertido' })
        .in('id', leadIds);

      return { 
        convertedCount: negocios?.length || 0,
        createdCompanies: companiesToCreate.length 
      };
    },
    onSuccess: (result) => {
      console.log('✅ Conversão concluída:', result);
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      queryClient.invalidateQueries({ queryKey: ['funnel-with-negocios-stages'] });
      queryClient.invalidateQueries({ queryKey: ['imported-leads'] });
      
      toast({
        title: "Leads convertidos com sucesso!",
        description: `${result.convertedCount} leads foram convertidos para negócios`,
      });
    },
    onError: (error: unknown) => {
      console.error('❌ Erro na conversão:', error);
      toast({
        title: "Erro ao converter leads",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useAutoConvertLeadsAfterImport = () => {
  const convertLeads = useConvertLeadsToNegocios();
  
  return useMutation({
    mutationFn: async ({ funnelId, targetStage = 'lead' }: { funnelId: string; targetStage?: string }) => {
      console.log('🔄 Auto-conversão de leads recém-importados');
      
      const { user } = useAuth();
      if (!user) throw new Error('Usuário não autenticado');

      // Buscar leads não convertidos (status diferente de 'convertido')
      const { data: unconvertedLeads, error } = await supabase
        .from('mod_comercial_vendas_imported_leads')
        .select('id')
        .eq('user_id', user.id)
        .neq('status', 'convertido')
        .order('created_at', { ascending: false })
        .limit(100); // Limitar para evitar sobrecarga

      if (error) throw error;

      if (!unconvertedLeads || unconvertedLeads.length === 0) {
        console.log('📋 Nenhum lead novo para converter');
        return { convertedCount: 0 };
      }

      const leadIds = unconvertedLeads.map(lead => lead.id);
      
      return await convertLeads.mutateAsync({
        leadIds,
        funnelId,
        targetStage
      });
    }
  });
};
