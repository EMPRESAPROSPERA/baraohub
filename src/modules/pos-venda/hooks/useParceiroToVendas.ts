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
        .from('mod_comercial_crm_funnels')
        .select('*')
        .eq('name', 'Vendas ADM')
        .eq('user_id', user.id)
        .single();

      if (funnelError || !funnel) {
        console.log('📋 Criando funil Vendas ADM...');
        
        const { data: newFunnel, error: createFunnelError } = await supabase
          .from('mod_comercial_crm_funnels')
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
            .from('funnel_stages')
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
        .from('funnel_stages')
        .select('*')
        .eq('funnel_id', funnel.id)
        .eq('is_active', true)
        .order('position', { ascending: true })
        .limit(1);

      if (stagesError || !stages?.length) throw new Error('Não foi possível encontrar estágios do funil');

      const firstStage = stages[0];

      // 3. Criar empresa se não existir
      let { data: company, error: companyError } = await supabase
        .from('companies')
        .select('*')
        .eq('name', data.clienteNome)
        .eq('user_id', user.id)
        .single();

      if (companyError || !company) {
        const { data: newCompany, error: createCompanyError } = await supabase
          .from('companies')
          .insert({
            name: data.clienteNome,
            email: data.clienteEmail,
            phone: data.clienteTelefone,
            type: 'client',
            status: 'prospect',
            user_id: user.id,
            tags: ['parceiro', data.parceiroNome]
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
        stage: firstStage.name,
        funnel_id: funnel.id,
        company_id: company.id,
        value: data.valor || 0,
        status: 'open',
        created_by: user.id,
        assigned_to: user.id,
        user_id: user.id,
        tags: ['parceiro', data.parceiroNome, 'proposta'],
        source: 'partner_referral',
        partner_name: data.parceiroNome
      };

      const { data: negocio, error: negocioError } = await supabase
        .from('mod_comercial_crm_negocios')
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