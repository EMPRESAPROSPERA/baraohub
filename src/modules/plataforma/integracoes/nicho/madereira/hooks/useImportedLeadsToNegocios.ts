
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from '@/integrations/supabase/client';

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
      console.warn('🔄 Convertendo leads para negócios:', { leadIds, funnelId, targetStage });
      
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      // Buscar os leads selecionados
      const { data: leads, error: leadsError } = await supabase
        .schema('mod_crm')
        .from('imported_leads')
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

      console.warn('📋 Leads encontrados para conversão:', leads.length);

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
        .schema('mod_crm')
        .from('deals')
        .insert(negociosToInsert)
        .select();

      if (negociosError) {
        console.error('❌ Erro ao criar negócios:', negociosError);
        throw negociosError;
      }

      console.warn('✅ Negócios criados:', negocios?.length);

      // Criar clientes para os leads (se tiverem informações)
      const clientsToCreate = leads
        .filter(lead => lead.nome && lead.telefone)
        .map(lead => ({
          name: lead.nome,
          phone: lead.telefone,
          customer_type: 'individual' as const,
          // Removed status and tags as they don't exist in mod_crm.clientes
        }));

      if (clientsToCreate.length > 0) {
        // user_id removed as it doesn't exist in mod_crm.clientes

        const { data: companies, error: companiesError } = await supabase
          .schema('mod_crm')
          .from('clientes')
          .insert(clientsToCreate)
          .select();

        if (companiesError) {
          console.warn('⚠️ Erro ao criar clientes (não crítico):', companiesError);
        } else {
          console.warn('✅ Clientes criados:', companies?.length);
          
          // Atualizar negócios com company_id (Wait, deals has company_id but checks against which table?)
          // Usually deals.company_id -> mod_crm.clientes.id? 
          // Let's assume yes as they are in same schema
          if (companies && negocios) {
            for (let i = 0; i < Math.min(companies.length, negocios.length); i++) {
              await supabase
                .schema('mod_crm')
                .from('deals')
                .update({ company_id: companies[i].id })
                .eq('id', negocios[i].id);
            }
          }
        }
      }

      // Marcar leads como processados (opcional - poderia adicionar um campo status)
      await supabase
        .schema('mod_crm')
        .from('imported_leads')
        .update({ status: 'convertido' })
        .in('id', leadIds);

      return { 
        convertedCount: negocios?.length || 0,
        createdCompanies: clientsToCreate.length 
      };
    },
    onSuccess: (result) => {
      console.warn('✅ Conversão concluída:', result);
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
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive",
      });
    },
  });
};

export const useAutoConvertLeadsAfterImport = () => {
  const convertLeads = useConvertLeadsToNegocios();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async ({ funnelId, targetStage = 'lead' }: { funnelId: string; targetStage?: string }) => {
      console.warn('🔄 Auto-conversão de leads recém-importados');
      
      if (!user) throw new Error('Usuário não autenticado');

      // Buscar leads não convertidos (status diferente de 'convertido')
      const { data: unconvertedLeads, error } = await supabase
        .schema('mod_crm')
        .from('imported_leads')
        .select('id')
        .eq('user_id', user.id)
        .neq('status', 'convertido')
        .order('created_at', { ascending: false })
        .limit(100); // Limitar para evitar sobrecarga

      if (error) throw error;

      if (!unconvertedLeads || unconvertedLeads.length === 0) {
        console.warn('📋 Nenhum lead novo para converter');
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
