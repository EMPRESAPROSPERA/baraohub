/**
 * Hook para sincronizar leads de marketing para o CRM (mod_comercial_crm_deals)
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useToast } from '@/core/ui/hooks/useToast';

interface SyncLeadToCRMData {
  leadId: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  source?: string | null;
  status?: string;
  interest?: string | null;
  budget_range?: string | null;
  notes?: string | null;
}

/**
 * Busca ou cria um funnel padrão para a empresa
 */
const getDefaultFunnel = async (companyId: string): Promise<string> => {
  // Tentar buscar qualquer funnel da empresa
  const { data: anyFunnel, error: anyError } = await supabase
    .from('vw_mod_comercial_crm_funnels')
    .select('id')
    .eq('hub_company_id', companyId)
    .limit(1)
    .maybeSingle();

  if (anyFunnel && !anyError) {
    return anyFunnel.id;
  }

  // Se não existir nenhum funnel, criar um padrão
  const { data: newFunnel, error: createError } = await supabase
    .from('vw_mod_comercial_crm_funnels')
    .insert({
      name: 'Funil Padrão',
      description: 'Funil padrão criado automaticamente',
      hub_company_id: companyId,
      is_active: true,
    })
    .select('id')
    .single();

  if (createError || !newFunnel) {
    console.error('Erro ao criar funnel padrão:', createError);
    // Se não conseguir criar funnel, usar um ID padrão ou lançar erro
    throw new Error('Não foi possível criar ou encontrar um funil para o CRM. Verifique se a tabela mod_comercial_crm_funnels existe.');
  }

  return newFunnel.id;
};

/**
 * Mapeia status de marketing para stage do CRM
 */
const mapStatusToStage = (status: string | undefined): string => {
  const statusMap: Record<string, string> = {
    'new': 'lead',
    'contacted': 'lead',
    'qualified': 'qualified',
    'converted': 'won',
    'lost': 'lost',
  };

  return statusMap[status || 'new'] || 'lead';
};

/**
 * Hook para sincronizar um lead de marketing para o CRM
 */
export const useSyncLeadToCRM = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();

  return useMutation({
    mutationFn: async (leadData: SyncLeadToCRMData) => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      // Buscar usuário atual
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      // Buscar ou criar funnel padrão
      const funnelId = await getDefaultFunnel(companyScope.companyId);

      // Mapear status para stage
      const stage = mapStatusToStage(leadData.status);

      // Preparar client_data
      const clientData = {
        name: leadData.name,
        email: leadData.email || null,
        phone: leadData.phone || null,
        source: leadData.source || 'Manual',
        interest: leadData.interest || null,
        budget_range: leadData.budget_range || null,
        notes: leadData.notes || null,
      };

      // Extrair valor do budget_range se possível
      let value: number | null = null;
      if (leadData.budget_range) {
        const match = leadData.budget_range.match(/R\$\s*(\d+)/i);
        if (match) {
          value = parseFloat(match[1]) * 1000; // Converte "R$ 10k" para 10000
        }
      }

      // Criar deal no CRM
      const { data: deal, error } = await supabase
        .from('vw_mod_comercial_crm_deals')
        .insert({
          title: leadData.name,
          description: leadData.notes || null,
          stage: stage,
          value: value,
          priority: 'medium',
          assigned_to: user.id,
          created_by: user.id,
          funnel_id: funnelId,
          hub_company_id: companyScope.companyId,
          company_id: companyScope.companyId,
          client_data: clientData,
          type: 'lead',
        })
        .select()
        .single();

      if (error) {
        console.error('Erro ao sincronizar lead para CRM:', error);
        throw error;
      }

      return deal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commercial-leads'] });
    },
    onError: (error: Error) => {
      console.error('Erro ao sincronizar lead para CRM:', error);
      // Não mostrar toast de erro aqui, pois é uma operação silenciosa
    },
  });
};

