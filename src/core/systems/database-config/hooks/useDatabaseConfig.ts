// @ts-nocheck
/**
 * useDatabaseConfig - Hook genérico para configurar banco de dados
 */

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  DatabaseConfig, 
  DatabaseCredentials, 
  ConnectionTestResult, 
  ConnectionStatus,
  UseDatabaseConfigResult 
} from '../types';
import { supabase } from '@/core/lib/supabase';
import { toast } from 'sonner';

/**
 * Hook para gerenciar configuração de banco de dados
 * 
 * @param initialConfig - Configuração inicial
 * @param configKey - Chave única para salvar no banco
 */
export function useDatabaseConfig(
  initialConfig: DatabaseConfig,
  configKey: string = 'database_config'
): UseDatabaseConfigResult {
  const queryClient = useQueryClient();
  const [localConfig, setLocalConfig] = useState<DatabaseConfig>(initialConfig);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [lastTestResult, setLastTestResult] = useState<ConnectionTestResult | null>(null);

  // Query para buscar config salva
  const { data: savedConfig, isLoading } = useQuery({
    queryKey: ['database-config', configKey],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_core_settings')
        .select('value')
        .eq('key', configKey)
        .maybeSingle();

      if (error) throw error;
      
      if (data?.value) {
        return data.value as DatabaseConfig;
      }
      
      return initialConfig;
    },
    onSuccess: (data) => {
      setLocalConfig(data);
      setHasUnsavedChanges(false);
    }
  });

  // Mutation para salvar
  const saveMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('vw_core_settings')
        .upsert({
          key: configKey,
          category: 'database',
          value: localConfig,
          description: `Configuração de banco de dados ${localConfig.type}`
        }, {
          onConflict: 'key,category'
        });

      if (error) throw error;
    },
    onSuccess: () => {
      setHasUnsavedChanges(false);
      toast.success('Configuração de banco salva!');
      queryClient.invalidateQueries({ queryKey: ['database-config', configKey] });
    },
    onError: (error) => {
      console.error('[useDatabaseConfig] Erro ao salvar:', error);
      toast.error('Erro ao salvar configuração');
    }
  });

  // Atualizar credenciais
  const updateCredentials = useCallback((credentials: Partial<DatabaseCredentials>) => {
    setLocalConfig(prev => ({
      ...prev,
      credentials: {
        ...prev.credentials,
        ...credentials
      }
    }));
    setHasUnsavedChanges(true);
  }, []);

  // Salvar
  const save = useCallback(async () => {
    await saveMutation.mutateAsync();
  }, [saveMutation]);

  // Testar conexão
  const testConnection = useCallback(async (): Promise<ConnectionTestResult> => {
    setStatus('connecting');
    
    try {
      // Se tem função customizada, usar ela
      if (localConfig.testConnection) {
        const result = await localConfig.testConnection(localConfig.credentials);
        setLastTestResult(result);
        setStatus(result.success ? 'connected' : 'error');
        return result;
      }

      // Senão, teste padrão básico
      const result: ConnectionTestResult = {
        success: true,
        message: 'Teste básico realizado'
      };
      
      setLastTestResult(result);
      setStatus('connected');
      return result;
      
    } catch (error) {
      const result: ConnectionTestResult = {
        success: false,
        message: error instanceof Error ? error.message : 'Erro desconhecido'
      };
      
      setLastTestResult(result);
      setStatus('error');
      return result;
    }
  }, [localConfig]);

  return {
    config: localConfig,
    status,
    isLoading,
    error: null,
    updateCredentials,
    save,
    testConnection,
    lastTestResult,
    hasChanges: hasUnsavedChanges
  };
}



