// @ts-nocheck
/**
 * useGenericSettings - Hook genérico para gerenciar settings
 * 
 * Hook completamente genérico que funciona com qualquer configuração
 */

import { useState, useCallback, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { SettingConfig, UseSettingsResult } from '../types';
import { supabase } from '@/core/lib/supabase';
import { toast } from 'sonner';

/**
 * Hook genérico para gerenciar settings
 * 
 * @example
 * ```tsx
 * const { values, setValue, save, hasChanges } = useGenericSettings({
 *   id: 'supabase',
 *   category: 'sistema',
 *   fields: [...],
 *   defaultValues: {...}
 * });
 * ```
 */
export function useGenericSettings(config: SettingConfig): UseSettingsResult {
  const [localValues, setLocalValues] = useState<Record<string, any>>(config.defaultValues || {});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Query para buscar settings do banco
  const { data: savedValues, isLoading, error, refetch } = useQuery({
    queryKey: ['settings', config.category, config.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_core_settings')
        .select('value')
        .eq('category', config.category)
        .eq('key', config.id)
        .maybeSingle();

      if (error) throw error;
      return data?.value || config.defaultValues || {};
    },
    onSuccess: (data) => {
      setLocalValues(data);
      setHasUnsavedChanges(false);
    }
  });

  // Mutation para salvar
  const saveMutation = useMutation({
    mutationFn: async (values: Record<string, any>) => {
      // Se tem função customizada, usar ela
      if (config.onSave) {
        await config.onSave(values);
        return;
      }

      // Senão, salvar no Supabase
      const { error } = await supabase
        .from('vw_core_settings')
        .upsert({
          category: config.category,
          key: config.id,
          value: values,
          description: config.description || `Configurações de ${config.id}`
        }, {
          onConflict: 'category,key'
        });

      if (error) throw error;
    },
    onSuccess: () => {
      setHasUnsavedChanges(false);
      toast.success('Configurações salvas com sucesso!');
      refetch();
    },
    onError: (error) => {
      console.error('[useGenericSettings] Erro ao salvar:', error);
      toast.error('Erro ao salvar configurações');
    }
  });

  // Mutation para testar
  const testMutation = useMutation({
    mutationFn: async (values: Record<string, any>) => {
      if (!config.onTest) {
        throw new Error('Função de teste não configurada');
      }

      return await config.onTest(values);
    },
    onSuccess: (success) => {
      if (success) {
        toast.success('Teste realizado com sucesso!');
      } else {
        toast.warning('Teste falhou. Verifique as configurações.');
      }
    },
    onError: (error) => {
      console.error('[useGenericSettings] Erro ao testar:', error);
      toast.error('Erro ao executar teste');
    }
  });

  // Atualizar um valor
  const setValue = useCallback((name: string, value: any) => {
    setLocalValues(prev => ({ ...prev, [name]: value }));
    setHasUnsavedChanges(true);
  }, []);

  // Atualizar múltiplos valores
  const setValues = useCallback((values: Record<string, any>) => {
    setLocalValues(prev => ({ ...prev, ...values }));
    setHasUnsavedChanges(true);
  }, []);

  // Salvar
  const save = useCallback(async () => {
    await saveMutation.mutateAsync(localValues);
  }, [localValues, saveMutation]);

  // Testar
  const test = useCallback(async () => {
    const result = await testMutation.mutateAsync(localValues);
    return result;
  }, [localValues, testMutation]);

  // Resetar
  const reset = useCallback(() => {
    setLocalValues(config.defaultValues || {});
    setHasUnsavedChanges(false);
  }, [config.defaultValues]);

  // Valores atuais (combina saved + local)
  const values = useMemo(() => {
    return { ...config.defaultValues, ...savedValues, ...localValues };
  }, [config.defaultValues, savedValues, localValues]);

  return {
    values,
    isLoading,
    error: error as Error | null,
    setValue,
    setValues,
    save,
    test,
    hasChanges: hasUnsavedChanges,
    reset,
    refetch: async () => { await refetch(); }
  };
}



