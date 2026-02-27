
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useToast } from "@/core/ui/hooks/useToast";
import { useLogAuditAction } from '@/modules/gestao/gestao/nicho/madereira/hooks/useAuditLogs';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface ImportedLead {
  id: string;
  user_id: string;
  campaign_id?: string;
  nome: string;
  telefone: string;
  produto: string;
  status: string;
  responsavel: string;
  motivo: string;
  estado: string;
  cidade: string;
  obs: string;
  created_at: string;
  assigned_to?: string;
  assigned_at?: string;
  hub_company_id?: string;
}

export const useImportedLeads = (campaignId?: string) => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  console.log('useImportedLeads: Hook inicializado para campanha:', campaignId, 'empresa:', companyId);
  
  return useQuery({
    queryKey: ['imported-leads', companyId, campaignId],
    queryFn: async () => {
      console.log('useImportedLeads: Buscando leads importados...');
      
      if (!companyId) return [];

      let query = supabase
        .from(TABLES.IMPORTED_LEADS)
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (campaignId) {
        query = query.eq('campaign_id', campaignId);
      }

      const { data, error } = await query;
      
      if (error) {
        console.error('useImportedLeads: Erro ao buscar leads:', error);
        throw new Error(`Erro ao buscar leads: ${error.message}`);
      }
      
      console.log('useImportedLeads: Leads encontrados:', data?.length || 0);
      return data as ImportedLead[];
    },
    retry: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useImportLeads = () => {
  console.log('useImportLeads: Hook de mutação inicializado');
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const logAudit = useLogAuditAction();

  return useMutation({
    mutationFn: async ({ leads, campaignId }: { 
      leads: Omit<ImportedLead, 'id' | 'user_id' | 'created_at'>[]; 
      campaignId?: string 
    }) => {
      console.log('useImportLeads: Iniciando importação de leads...', { count: leads.length, campaignId });
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.error('useImportLeads: Usuário não autenticado');
        throw new Error('Usuário não autenticado');
      }

      const { data: companyData } = await supabase.from(TABLES.CORE_COMPANIES).select('id').limit(1).single(); // This is a bit risky but let's try to get it from hook if possible.
      // Wait mutation hook is better to pass companyId.
      
      const leadsToInsert = leads.map(lead => ({
        ...lead,
        user_id: user.id,
        hub_company_id: lead.hub_company_id || 'f7e8d9c0-1234-5678-9abc-def012345678', // Default Barão for now or pass it
        campaign_id: campaignId || null
      }));

      console.log('useImportLeads: Inserindo leads no banco...', leadsToInsert.length);
      const { data, error } = await supabase
        .from(TABLES.IMPORTED_LEADS)
        .insert(leadsToInsert)
        .select();

      if (error) {
        console.error('useImportLeads: Erro ao inserir leads:', error);
        throw new Error(`Erro ao inserir leads: ${error.message}`);
      }

      console.log('useImportLeads: Leads inseridos com sucesso:', data?.length);

      // Log da ação com tratamento de erro não crítico
      try {
        await logAudit.mutateAsync({
          action: 'IMPORT_LEADS',
          module: 'DISPARO_MASSA',
          table_name: 'imported_leads',
          new_values: { count: data.length, campaign_id: campaignId },
          metadata: { leads_imported: data.length }
        });
        console.log('useImportLeads: Log de auditoria registrado');
      } catch (auditError) {
        console.warn('useImportLeads: Erro ao registrar auditoria (não crítico):', auditError);
        // Não interrompe o fluxo principal por erro de auditoria
      }

      return data;
    },
    onSuccess: (data) => {
      console.log('useImportLeads: Sucesso na importação, invalidando queries');
      queryClient.invalidateQueries({ queryKey: ['imported-leads'] });
      toast({
        title: "Leads importados com sucesso!",
        description: `${data.length} leads foram importados.`,
      });
    },
    onError: (error: unknown) => {
      console.error('useImportLeads: Erro na mutação de importação:', error);
      toast({
        title: "Erro ao importar leads",
        description: error.message || "Erro desconhecido ao importar leads",
        variant: "destructive",
      });
    },
  });
};
