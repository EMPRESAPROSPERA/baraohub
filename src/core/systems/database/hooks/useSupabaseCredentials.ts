/**
 * Hook para gerenciar credenciais do Supabase
 * 
 * Acesso restrito apenas a superadmins.
 * Inclui cache e verificação automática de permissões.
 */

import { useCallback, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SupabaseCredentialsService } from '../services/supabaseCredentialsService';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';
import { runAllEncryptionTests } from '../utils/encryptionTests';
import type {
  SupabaseConnectionTestResult,
  SupabaseCredentials,
  SupabaseCredentialsForWebhook,
  SupabaseCredentialsInput
} from '../types/supabaseCredentials';

/**
 * Hook para gerenciar credenciais do Supabase
 * 
 * @returns Objeto com credenciais, funções de gerenciamento e estado de loading
 * 
 * @example
 * ```tsx
 * const { credentials, isLoading, saveCredentials, updateCredentials, testConnection } = useSupabaseCredentials();
 * 
 * if (isLoading) return <div>Carregando...</div>;
 * if (!credentials) return <div>Nenhuma credencial configurada</div>;
 * 
 * return (
 *   <div>
 *     <p>URL: {credentials.url}</p>
 *     <button onClick={() => testConnection()}>Testar Conexão</button>
 *   </div>
 * );
 * ```
 */
export function useSupabaseCredentials() {
  const queryClient = useQueryClient();
  const { data: permissions } = useUserPermissions();
  const isSuperAdmin = permissions?.isSuperAdmin || false;

  // Query para buscar credenciais
  const {
    data: credentials,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['supabase-credentials'],
    queryFn: async () => {
      const result = await SupabaseCredentialsService.getSupabaseCredentials();
      if (!result.success) {
        throw new Error(result.error || 'Erro ao buscar credenciais');
      }
      return result.data!;
    },
    enabled: isSuperAdmin, // Só busca se for superadmin
    staleTime: 5 * 60 * 1000, // Cache por 5 minutos
    retry: false,
  });

  // Mutation para salvar credenciais
  const saveMutation = useMutation({
    mutationFn: async (input: SupabaseCredentialsInput) => {
      const result = await SupabaseCredentialsService.saveSupabaseCredentials(input);
      if (!result.success) {
        throw new Error(result.error || 'Erro ao salvar credenciais');
      }
      return result.data!;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supabase-credentials'] });
    },
  });

  // Mutation para atualizar credenciais
  const updateMutation = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: Partial<SupabaseCredentialsInput> }) => {
      const result = await SupabaseCredentialsService.updateSupabaseCredentials(id, input);
      if (!result.success) {
        throw new Error(result.error || 'Erro ao atualizar credenciais');
      }
      return result.data!;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supabase-credentials'] });
    },
  });

  // Mutation para testar conexão
  const testMutation = useMutation({
    mutationFn: async () => {
      return await SupabaseCredentialsService.testConnection();
    },
  });

  // Função para obter credenciais descriptografadas para webhook
  const getDecryptedForWebhook = useCallback(
    async (authorizationToken?: string): Promise<SupabaseCredentialsForWebhook | null> => {
      return await SupabaseCredentialsService.getDecryptedCredentialsForWebhook(authorizationToken);
    },
    []
  );

  // Função para salvar credenciais
  const saveCredentials = useCallback(
    async (input: SupabaseCredentialsInput) => {
      if (!isSuperAdmin) {
        throw new Error('Acesso negado: apenas superadmin pode salvar credenciais');
      }
      return saveMutation.mutateAsync(input);
    },
    [isSuperAdmin, saveMutation]
  );

  // Função para atualizar credenciais
  const updateCredentials = useCallback(
    async (id: string, input: Partial<SupabaseCredentialsInput>) => {
      if (!isSuperAdmin) {
        throw new Error('Acesso negado: apenas superadmin pode atualizar credenciais');
      }
      return updateMutation.mutateAsync({ id, input });
    },
    [isSuperAdmin, updateMutation]
  );

  // Função para testar conexão
  const testConnection = useCallback(async () => {
    if (!isSuperAdmin) {
      throw new Error('Acesso negado: apenas superadmin pode testar conexão');
    }
    return testMutation.mutateAsync();
  }, [isSuperAdmin, testMutation]);

  // Função para testar criptografia
  const testEncryption = useCallback(async () => {
    if (!isSuperAdmin) {
      throw new Error('Acesso negado: apenas superadmin pode testar criptografia');
    }
    return await runAllEncryptionTests();
  }, [isSuperAdmin]);

  return {
    // Dados
    credentials: credentials || null,
    isLoading,
    error: error as Error | null,

    // Estado das mutations
    isSaving: saveMutation.isPending,
    isUpdating: updateMutation.isPending,
    isTesting: testMutation.isPending,

    // Resultados
    testResult: testMutation.data || null,

    // Funções
    saveCredentials,
    updateCredentials,
    testConnection,
    testEncryption,
    getDecryptedForWebhook,
    refetch,

    // Permissões
    isSuperAdmin,
    hasAccess: isSuperAdmin,
  };
}

/**
 * Hook simplificado para apenas obter credenciais (read-only)
 * 
 * @returns Credenciais ou null
 */
export function useSupabaseCredentialsReadOnly(): SupabaseCredentials | null {
  const { credentials } = useSupabaseCredentials();
  return credentials;
}

/**
 * Hook para obter credenciais formatadas para webhook
 * 
 * @param authorizationToken Token de autorização (opcional)
 * @returns Credenciais formatadas para webhook ou null
 */
export function useSupabaseCredentialsForWebhook(authorizationToken?: string) {
  const [webhookCredentials, setWebhookCredentials] = useState<SupabaseCredentialsForWebhook | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { getDecryptedForWebhook, isSuperAdmin } = useSupabaseCredentials();

  useEffect(() => {
    if (!isSuperAdmin && !authorizationToken) {
      setWebhookCredentials(null);
      return;
    }

    setIsLoading(true);
    getDecryptedForWebhook(authorizationToken)
      .then(setWebhookCredentials)
      .catch((error) => {
        console.error('[useSupabaseCredentialsForWebhook] Erro:', error);
        setWebhookCredentials(null);
      })
      .finally(() => setIsLoading(false));
  }, [authorizationToken, getDecryptedForWebhook, isSuperAdmin]);

  return {
    credentials: webhookCredentials,
    isLoading,
  };
}

