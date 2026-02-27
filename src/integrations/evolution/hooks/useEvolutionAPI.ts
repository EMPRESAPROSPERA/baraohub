import { useCallback, useEffect, useRef, useState } from 'react';
import { createEvolutionAPIClient } from '../services/legacy/api';

// 👇 Importa EvolutionAPIConfig do MESMO módulo do cliente HTTP (evita conflito)
import type { EvolutionAPIConfig } from '../services/legacy/api';

import { SupabaseService } from '../services/legacy/supabase';
import type {
  EvolutionAPILog,
  EvolutionAPIStatus,
  HealthStatus,
  InstanceInfo,
  SendMessagePayload,
  SendMessageResponse,
  UseEvolutionAPIReturn,
} from '../types/compat';

/**
 * Main Evolution API hook - handles all API operations and state management
 * Integrates with Supabase for persistence and logging
 */
export const useEvolutionAPI = (initialConfig?: EvolutionAPIConfig): UseEvolutionAPIReturn => {
  const [client, setClient] = useState<ReturnType<typeof createEvolutionAPIClient> | null>(null);
  const [config, setConfigState] = useState<EvolutionAPIConfig | null>(initialConfig || null);
  const [status, setStatus] = useState<EvolutionAPIStatus>('idle');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const supabaseRef = useRef<SupabaseService | null>(null);

  // Initialize Supabase service
  useEffect(() => {
    try {
      supabaseRef.current = new SupabaseService();
    } catch (error) {
      console.error('Failed to initialize Supabase service:', error);
    }
  }, []);

  // Load configuration from Supabase on mount
  useEffect(() => {
    const loadConfig = async () => {
      if (!supabaseRef.current) {
        return;
      }
      
      if (config) {
        return;
      }

      try {
        const activeIntegration = await supabaseRef.current.getActiveIntegration();
        
        if (activeIntegration) {
          const loadedConfig: EvolutionAPIConfig = {
            baseURL: activeIntegration.api_url,
            apiKey: activeIntegration.api_key,
            timeout: 15000
          };
          setConfigState(loadedConfig);
        }
      } catch (error) {
        console.warn('Não foi possível carregar configuração do Supabase:', error);
      }
    };

    loadConfig();
  }, [config]);

  // Create API client when config changes
  useEffect(() => {
    if (config) {
      const newClient = createEvolutionAPIClient(config);
      setClient(newClient);
      setStatus('connected');
      console.log('API configurada com sucesso');
    } else {
      setClient(null);
      setStatus('idle');
    }
  }, [config]);

  // Send message
  const sendMessage = useCallback(async (payload: SendMessagePayload): Promise<SendMessageResponse> => {
    if (!client) {
      throw new Error('API não configurada');
    }

    setIsLoading(true);
    setError(null);
    setStatus('loading');

    try {
      console.log('Enviando mensagem...', payload);

      let responseData: unknown;

      if (payload.text) {
        responseData = await client.sendTextMessage(payload.instance, {
          number: payload.number,
          text: payload.text
        });
      } else if (payload.media) {
        responseData = await client.sendMediaMessage(payload.instance, {
          number: payload.number,
          media: payload.media
        });
      } else {
        throw new Error('Mensagem deve conter texto ou mídia');
      }

      console.log('Mensagem enviada com sucesso', responseData);
      setStatus('connected');
      
      // ✅ CORREÇÃO: Retornar estrutura SendMessageResponse válida
      const response: SendMessageResponse = {
        success: true,
        data: responseData,
        timestamp: responseData?.timestamp || Date.now(),
        id: responseData?.key?.id || responseData?.messageId || null
      };
      
      return response;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      setError(error instanceof Error ? error : new Error(errorMessage));
      setStatus('error');
      console.error(`Erro ao enviar mensagem: ${errorMessage}`, error);
      
      // ✅ CORREÇÃO: Retornar estrutura SendMessageResponse de erro
      const errorResponse: SendMessageResponse = {
        success: false,
        error: errorMessage,
        data: null
      };
      
      return errorResponse;
    } finally {
      setIsLoading(false);
    }
  }, [client]);

  // Get instance info
  const getInstanceInfo = useCallback(async (instance: string): Promise<InstanceInfo> => {
    if (!client) {
      throw new Error('API não configurada');
    }

    try {
      console.log(`Buscando informações da instância: ${instance}`);
      const info = await client.getInstanceInfo(instance);
      console.log('Informações da instância obtidas', info);
      return info;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      console.error(`Erro ao buscar informações da instância: ${errorMessage}`, error);
      throw error;
    }
  }, [client]);

  // Fetch messages
  const fetchMessages = useCallback(async (params: {
    instance: string;
    where: {
      key: {
        remoteJid: string;
      };
    };
    limit?: number;
  }) => {
    if (!client) {
      throw new Error('API não configurada');
    }

    try {
      console.log('Buscando mensagens...', params);
      const response = await client.fetchMessages(params.instance, params);
      console.log('Mensagens buscadas com sucesso', response);
      return response;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      console.error(`Erro ao buscar mensagens: ${errorMessage}`, error);
      throw error;
    }
  }, [client]);

  return {
    status,
    sendMessage,
    fetchMessages,
    getInstanceInfo,
    isConnected: status === 'connected',
    isLoading,
    error
  };
};
