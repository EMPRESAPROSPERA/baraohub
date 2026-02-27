import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { z } from 'zod';

// Schema de validação para Evolution API
const evolutionApiSchema = z.object({
  url: z.string().url('URL da API inválida').min(1, 'URL é obrigatória'),
  apiKey: z.string().min(1, 'Token da API é obrigatório'),
  instanceName: z.string().min(1, 'Nome da instância é obrigatório'),
});

export type EvolutionApiConfig = z.infer<typeof evolutionApiSchema>;

interface IntegrationConfig {
  id?: string;
  integration_type: string;
  config_data: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useIntegrationConfig = (integrationType: string) => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Query para buscar configuração existente
  const { data: config, isLoading, error } = useQuery({
    queryKey: ['integration-config', companyId, integrationType],
    queryFn: async () => {
      if (!companyId) throw new Error('Company not found');

      const { data, error} = await supabase
        .schema('mod_attendance')
        .from('integration_configs')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('integration_type', integrationType)
        .maybeSingle();

      if (error) throw error;
      return data as IntegrationConfig | null;
    },
    enabled: !!companyId,
  });

  // Mutation para salvar configuração
  const saveConfigMutation = useMutation({
    mutationFn: async (configData: Record<string, unknown>) => {
      if (!companyId) throw new Error('Company not found');

      // Validação específica para Evolution API
      if (integrationType === 'evolution_api') {
        evolutionApiSchema.parse(configData);
      }

      const payload = {
        hub_company_id: companyId,
        integration_type: integrationType,
        config_data: configData,
        is_active: true,
      };

      if (config?.id) {
        // Update existing config
        const { data, error } = await supabase
          .schema('mod_attendance')
          .from('integration_configs')
          .update({
            config_data: configData,
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', config.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Insert new config
        const { data, error } = await supabase
          .schema('mod_attendance')
          .from('integration_configs')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['integration-config', companyId, integrationType] 
      });
      
      toast({
        title: 'Configuração salva!',
        description: `As configurações da ${integrationType === 'evolution_api' ? 'Evolution API' : integrationType} foram salvas com sucesso.`,
      });
    },
    onError: (error: unknown) => {
      console.error('Error saving integration config:', error);
      
      let errorMessage = 'Erro ao salvar configurações.';
      
      if (error instanceof z.ZodError) {
        errorMessage = error.errors[0]?.message || 'Dados inválidos fornecidos.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: 'Erro ao salvar',
        description: errorMessage,
        variant: 'destructive',
      });
    },
  });

  // Mutation para testar configuração
  const testConfigMutation = useMutation({
    mutationFn: async (configData: EvolutionApiConfig) => {
      // Validar dados antes do teste
      evolutionApiSchema.parse(configData);

      // Tentar fazer uma requisição de teste para a Evolution API
      const cleanInstanceName = configData.instanceName.trim().replace(/\s+/g, '%20');
      const testUrl = `${configData.url}/instance/connectionState/${cleanInstanceName}`;
      
      const response = await fetch(testUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'apikey': configData.apiKey,
        },
      });

      if (!response.ok) {
        throw new Error(`Erro na conexão: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      return result;
    },
    onSuccess: (result) => {
      toast({
        title: 'Teste realizado!',
        description: `Conexão com a Evolution API estabelecida. Status: ${result.state || 'conectado'}`,
      });
    },
    onError: (error: unknown) => {
      console.error('Error testing Evolution API:', error);
      
      let errorMessage = 'Erro ao testar conexão com a Evolution API.';
      
      if (error instanceof z.ZodError) {
        errorMessage = error.errors[0]?.message || 'Dados inválidos para teste.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: 'Erro no teste',
        description: errorMessage,
        variant: 'destructive',
      });
    },
  });

  return {
    config,
    isLoading,
    error,
    saveConfig: saveConfigMutation.mutate,
    isSaving: saveConfigMutation.isPending,
    testConfig: testConfigMutation.mutate,
    isTesting: testConfigMutation.isPending,
  };
};