import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { debug } from '@/core/modules/debug-control';
import { useToast } from "@/core/ui/hooks/useToast";

/**
 * Tipagem da tabela `whatsapp_integrations` no Supabase.
 */
export interface WhatsAppIntegration {
  id: string;
  user_id: string;
  instance_name: string;
  api_key: string;
  api_url: string;
  webhook_url?: string;
  is_connected: boolean;
  is_active: boolean;
  auto_reply: boolean;
  auto_reply_message?: string;
  business_hours_enabled: boolean;
  business_hours_start: string;
  business_hours_end: string;
  connection_status: string;
  last_connection_check: string;
  evolution_settings?: any;
  webhook_config?: any;
  created_at: string;
  updated_at: string;
}

/**
 * Tipagem da tabela `whatsapp_metrics` no Supabase.
 */
export interface WhatsAppMetrics {
  id: string;
  integration_id: string;
  conversations_today: number;
  messages_pending: number;
  response_rate: number;
  avg_response_time_minutes: number;
  last_updated: string;
}

/**
 * Hook principal para gestão de integrações WhatsApp
 * - Busca integrações cadastradas
 * - Gerencia mutações: salvar, testar conexão e excluir
 * - Retorna métricas da integração ativa
 */
export const useWhatsAppIntegration = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  /**
   * 🔍 Consulta todas as integrações cadastradas no Supabase
   */
  const { data: integrations, isLoading } = useQuery({
    queryKey: ['whatsapp-instances'],
    queryFn: async () => {
      debug.api('Buscando integrações WhatsApp...');
      
      // First try whatsapp_instances
      const { data: instancesData, error: instancesError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('id, instance_name, instance_key, webhook_url, is_active, status, hub_company_id, is_global, scope_set_id, effective_scope, created_at, updated_at, created_by, phone_number, qr_code, import_source, setup_completed');
      
      if (!instancesError && instancesData) {
        debug.api('✅ Encontradas integrações em whatsapp_instances:', instancesData.length);
        // Mapear instance_key para api_key e adicionar api_url padrão
        return instancesData.map(instance => ({
          ...instance,
          api_key: (instance as any).instance_key || '', // Mapear instance_key para api_key
          api_url: 'https://api.chatprospero.com.br', // URL padrão da Evolution API (pode ser configurável depois)
          is_connected: (instance as any).status === 'connected' || (instance as any).status === 'open',
          connection_status: (instance as any).status || 'disconnected',
          last_connection_check: (instance as any).updated_at || null,
          auto_reply: false,
          auto_reply_message: '',
          business_hours_enabled: false,
          business_hours_start: '09:00',
          business_hours_end: '18:00',
          user_id: (instance as any).created_by || '',
          // ✅ Preservar campos novos: import_source e setup_completed
          import_source: (instance as any).import_source || null,
          setup_completed: (instance as any).setup_completed ?? false,
        })) as WhatsAppIntegration[];
      }
      
      // Fallback to whatsapp_integrations
      debug.api('🔄 Fallback para whatsapp_integrations...');
      const { data: integrationsData, error: integrationsError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('*');
      
      if (integrationsError) {
        console.error('⚠️ Tabelas WhatsApp não encontradas - módulo não instalado?', integrationsError.message);
        // Retornar array vazio ao invés de throw para não quebrar a UI
        return [];
      }
      
      console.log('✅ Encontradas integrações em whatsapp_integrations:', integrationsData?.length || 0);
      return integrationsData as WhatsAppIntegration[];
    },
  });

  /**
   * 📊 Consulta as métricas da primeira instância ativa (conectada)
   */
  const { data: metrics } = useQuery({
    queryKey: ['whatsapp-metrics'],
    enabled: !!integrations?.length, // Só executa se houver integrações carregadas
    queryFn: async () => {
      const activeIntegration = integrations?.find(i => i.is_connected);
      if (!activeIntegration) return null;

      const { data, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_metrics')
        .select('*')
        .eq('instance_id', activeIntegration.id) // ✅ Corrigido: usar instance_id ao invés de integration_id
        .maybeSingle();
      
      if (error) {
        console.error('❌ Erro ao buscar métricas:', error);
        return null;
      }
      return data as WhatsAppMetrics;
    },
  });

  /**
   * 🔁 Retorno simplificado para a primeira integração
   * (compatibilidade com componentes legados)
   */
  const integration = integrations?.[0];

  /**
   * 💾 Mutações para criar ou atualizar uma integração
   */
  const saveIntegration = useMutation({
    mutationFn: async (configData: any) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Ensure is_connected is included in the data
      const dataWithConnection = {
        ...configData,
        is_connected: configData.is_connected ?? false,
      };

      // Se tem ID válido (não é 'new'), atualiza; senão, cria nova
      const isUpdate = dataWithConnection.id && dataWithConnection.id !== 'new' && dataWithConnection.id.length > 10;
      
      if (isUpdate) {
        console.log('🔄 Atualizando integração existente:', dataWithConnection.id);
        const { data, error } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .update(dataWithConnection)
          .eq('id', dataWithConnection.id)
          .select()
          .single();
        
        if (error) throw error;
        return data;
      } else {
        console.log('➕ Criando nova integração');
        // Remove o ID 'new' antes de inserir
        const { id, ...dataForInsert } = dataWithConnection;
        
        const { data, error } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .insert({
            user_id: user.id,
            ...dataForInsert
          })
          .select()
          .single();
        
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
      toast({
        title: "Sucesso",
        description: "Configuração salva com sucesso!",
      });
    },
    onError: (error) => {
      console.error('Erro ao salvar integração:', error);
      toast({
        title: "Erro",
        description: "Erro ao salvar configuração",
        variant: "destructive",
      });
    },
  });

  /**
   * 🔌 Testa a conexão com a API da instância ativa
   * Atualiza o status de conexão no Supabase
   */
  const testConnection = useMutation({
    mutationFn: async (integrationId?: string) => {
      // Se um ID específico foi fornecido, usar essa integração
      // Senão, usar a primeira disponível ou a conectada
      let activeIntegration;
      
      if (integrationId) {
        activeIntegration = integrations?.find(i => i.id === integrationId);
      } else {
        activeIntegration = integrations?.find(i => i.is_connected) || integrations?.[0];
      }
      
      if (!activeIntegration) throw new Error('Nenhuma integração configurada');

      try {
        debug.api('🔌 Testando conexão com:', {
          api_url: activeIntegration.api_url,
          instance_name: activeIntegration.instance_name,
          api_key_length: activeIntegration.api_key?.length || 0
        });
        
        // Obter api_key (mapeado de instance_key) e api_url (com padrão)
        const apiKey = activeIntegration.api_key || (activeIntegration as any).instance_key;
        const apiUrl = activeIntegration.api_url || 'https://api.chatprospero.com.br';
        
        // Validar campos obrigatórios
        if (!activeIntegration.instance_name) {
          throw new Error('Nome da instância não configurado. Por favor, configure o nome da instância antes de testar a conexão.');
        }
        
        if (!apiKey) {
          throw new Error('API Key não configurada. Por favor, configure a API Key (Instance Key) antes de testar a conexão.');
        }
        
        // Validar formato da URL
        if (!apiUrl.startsWith('http://') && !apiUrl.startsWith('https://')) {
          throw new Error(`URL da API inválida: "${apiUrl}". Deve ser uma URL absoluta (http:// ou https://)`);
        }

        const baseUrl = apiUrl.replace(/\/$/, '');
        const response = await fetch(`${baseUrl}/instance/connectionState/${activeIntegration.instance_name}`, {
          method: 'GET',
          headers: {
            'apikey': apiKey,
          },
        });

        debug.api('📡 Resposta da API:', {
          status: response.status,
          statusText: response.statusText,
          headers: Object.fromEntries(response.headers.entries())
        });
        
        if (!response.ok) {
          const contentType = response.headers.get('content-type') || '';
          let errorText = '';
          try {
            if (contentType.includes('application/json')) {
              const errorJson = await response.json();
              errorText = JSON.stringify(errorJson);
            } else {
              errorText = await response.text();
            }
          } catch {
            errorText = 'Erro desconhecido';
          }
          throw new Error(`Erro na API: ${response.status} ${response.statusText}\n${errorText.substring(0, 200)}`);
        }

        // Verificar Content-Type antes de fazer parse
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          const textResponse = await response.text();
          throw new Error(`Resposta não é JSON. Content-Type: ${contentType}\nResposta: ${textResponse.substring(0, 200)}`);
        }

        const result = await response.json();
        
        // Atualiza os dados no banco com base na resposta da API
        await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .update({
            is_connected: result.instance?.state === 'open',
            connection_status: result.instance?.state || 'disconnected',
            last_connection_check: new Date().toISOString()
          })
          .eq('id', activeIntegration.id);

        return {
          connected: result.instance?.state === 'open',
          status: result.instance?.state,
          message: result.instance?.state === 'open' ? 'Conectado' : 'Desconectado'
        };
      } catch (error) {
        return {
          connected: false,
          message: `Erro: ${error.message}`
        };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
    },
  });

  /**
   * 🗑️ Exclui uma integração do banco de dados
   * Supõe que a exclusão em cascata está configurada para remover métricas/logs
   */
  const deleteIntegration = useMutation({
    mutationFn: async (integrationId: string) => {
      console.log('🗑️ Iniciando exclusão da integração:', integrationId);
      
      if (!integrationId) {
        throw new Error('ID da integração é obrigatório');
      }
      
      // Validação: garantir que a integração exista
      const { data: integration, error: checkError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('id, instance_name')
        .eq('id', integrationId)
        .single();
        
      if (checkError || !integration) {
        throw new Error('Integração não encontrada');
      }

      console.log(`✅ Integração encontrada: ${integration.instance_name}`);

      // Exclusão da integração principal (assume cascade no Supabase)
      const { error: deleteError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .delete()
        .eq('id', integrationId);
      
      if (deleteError) {
        console.error('❌ Erro ao excluir integração:', deleteError);
        throw new Error(`Falha ao excluir integração: ${deleteError.message}`);
      }
      
      console.log('✅ Integração excluída com sucesso (cascade aplicado)!');
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
      queryClient.invalidateQueries({ queryKey: ['whatsapp-metrics'] });
      toast({
        title: "Sucesso",
        description: "Integração excluída com sucesso!",
      });
    },
    onError: (error) => {
      console.error('💥 Erro ao excluir integração:', error);
      toast({
        title: "Erro",
        description: error.message || "Erro ao excluir integração",
        variant: "destructive",
      });
    },
  });

  return {
    integrations,       // Todas as integrações disponíveis
    integration,        // Primeira (legado)
    metrics,            // Métricas da instância ativa
    isLoading,          // Carregamento inicial
    saveIntegration,    // Mutação de salvar/criar
    testConnection,     // Mutação para testar conexão
    deleteIntegration,  // Mutação para deletar
  };
};
