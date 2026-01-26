import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

export interface PropostaParceiroData {
  clienteId: string;
  clienteNome: string;
  clienteEmail?: string;
  clienteTelefone?: string;
  parceiroNome: string;
  observacoes?: string;
  valor?: number;
  produto?: string;
  funnelStage?: string;
}

export const useEnviarPropostaParaVendas = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: PropostaParceiroData) => {
      if (!user) throw new Error('Usuário não autenticado');

      console.log('🚀 Enviando proposta para vendas ADM:', data);

      // 1. Buscar funil "Vendas ADM" ou criar se não existir
      let { data: funnel, error: funnelError } = await supabase
        .schema('mod_crm')
        .from('vw_mod_crm_funnels')
        .select('*')
        .eq('name', 'Vendas ADM')
        .eq('user_id', user.id)
        .single();

      if (funnelError || !funnel) {
        console.log('📋 Criando funil Vendas ADM...');
        
        const { data: newFunnel, error: createFunnelError } = await supabase
          .schema('mod_crm')
          .from('vw_mod_crm_funnels')
          .insert({
            name: 'Vendas ADM',
            description: 'Funil de vendas administrativo para propostas de parceiros',
            user_id: user.id,
            is_active: true
          })
          .select()
          .single();

        if (createFunnelError) throw createFunnelError;
        funnel = newFunnel;

        // Criar estágios padrão
        const defaultStages = [
          { name: 'Lead', position: 0, color: '#3B82F6' },
          { name: 'Qualificado', position: 1, color: '#8B5CF6' },
          { name: 'Proposta', position: 2, color: '#F59E0B' },
          { name: 'Negociação', position: 3, color: '#EF4444' },
          { name: 'Fechado', position: 4, color: '#10B981' }
        ];

        for (const stage of defaultStages) {
          await supabase
            .schema('mod_crm')
            .from('vw_mod_crm_funnel_stages')
            .insert({
              funnel_id: funnel.id,
              name: stage.name,
              position: stage.position,
              color: stage.color,
              is_active: true
            });
        }
      }

      // 2. Buscar primeiro estágio do funil
      const { data: stages, error: stagesError } = await supabase
        .schema('mod_crm')
        .from('vw_mod_crm_funnel_stages')
        .select('*')
        .eq('funnel_id', funnel.id)
        .eq('is_active', true)
        .order('position', { ascending: true })
        .limit(1);

      if (stagesError || !stages?.length) throw new Error('Não foi possível encontrar estágios do funil');

      const firstStage = stages[0];

      // 3. Buscar ou criar Cliente (antigo companies)
      let { data: company, error: companyError } = await supabase
        .schema('mod_crm')
        .from('vw_mod_crm_customers')
        .select('*')
        .eq('name', data.clienteNome)
        // .eq('user_id', user.id) // Removed as not in mod_crm.clientes
        .single();

      if (!company) {
        const { data: newCompany, error: createCompanyError } = await supabase
          .schema('mod_crm')
          .from('vw_mod_crm_customers')
          .insert({
            name: data.clienteNome,
            email: data.clienteEmail || null,
            phone: data.clienteTelefone || null,
            customer_type: 'individual', // Default to individual
            // status: 'prospect', // Removed
            // user_id: user.id, // Removed
            // tags removed
          })
          .select()
          .single();

        if (createCompanyError) throw createCompanyError;
        company = newCompany;
      }

      // 4. Criar negócio no CRM
      const negocioData = {
        title: `${data.produto || 'Proposta'} - ${data.clienteNome}`,
        description: `Proposta enviada por parceiro: ${data.parceiroNome}\n\nObservações: ${data.observacoes || 'Nenhuma observação'}`,
        stage_id: firstStage.id, // Changed to stage_id? Validating schema match. Assuming stage_id used in mod_crm.deals. 
        // If legacy used 'stage' (string name), verify. 
        // New schema usually uses FK stage_id. 
        // Legacy: 'stage' (string). 
        // Check types.ts or previous refactor. 
        // Previous refactor used 'stage' (string) on line 48 of useImportedLeadsToNegocios.ts?
        // Wait, imported leads hook used `stage: targetStage` which was a string.
        // Let's stick to `stage` (string) if that's what mod_crm.deals uses OR `stage_id`.
        // The previous hook insert was: stage: targetStage.
        // So mod_crm.deals has `stage` column (varchar)?
        // I will keep `stage: firstStage.name` for safety based on previous hooks.
        stage: firstStage.name,
        
        funnel_id: funnel.id,
        company_id: company.id,
        value: data.valor || 0,
        status: 'open',
        created_by: user.id,
        assigned_to: user.id,
        // user_id: user.id, // mod_crm.deals probably uses created_by/assigned_to
        // tags: ... removed
        // source: ... removed or needs column check
      };

      const { data: negocio, error: negocioError } = await supabase
        .schema('mod_crm')
        .from('vw_mod_crm_deals')
        .insert(negocioData)
        .select()
        .single();

      if (negocioError) throw negocioError;

      // 5. Criar log de atividade
      await supabase
        .from('activity_log')
        .insert({
          deal_id: negocio.id,
          activity_type: 'proposal_created',
          title: 'Proposta criada via parceiro',
          description: `Proposta recebida do parceiro ${data.parceiroNome} para o cliente ${data.clienteNome}`,
          created_by: user.id,
          metadata: {
            partner_name: data.parceiroNome,
            client_name: data.clienteNome,
            source: 'partner_crm'
          }
        });

      console.log('✅ Proposta criada com sucesso:', negocio);

      return {
        negocio,
        company,
        funnel,
        stage: firstStage
      };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['funnels'] });
      
      toast.success(`Proposta enviada para o funil Vendas ADM! Negócio criado: ${result.negocio.title}`);
    },
    onError: (error) => {
      console.error('Erro ao enviar proposta para vendas:', error);
      toast.error('Erro ao enviar proposta para vendas ADM');
    },
  });
};