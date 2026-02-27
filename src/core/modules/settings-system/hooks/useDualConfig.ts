/**
 * useDualConfig - Hook para gerenciar modo dual (Lovable + Custom)
 * 
 * Gerencia switch entre configurações Lovable e customizadas
 */

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/core/lib/supabase';
import { toast } from 'sonner';

export interface UseDualConfigResult {
  /** Modo ativo ('lovable' ou 'custom') */
  activeMode: 'lovable' | 'custom';
  
  /** Trocar modo ativo */
  setActiveMode: (mode: 'lovable' | 'custom') => Promise<void>;
  
  /** Valores do Lovable */
  lovableValues: Record<string, unknown>;
  
  /** Valores customizados */
  customValues: Record<string, unknown>;
  
  /** Atualizar valor customizado */
  setCustomValue: (name: string, value: unknown) => void;
  
  /** Salvar valores customizados */
  saveCustomValues: () => Promise<void>;
  
  /** Se está carregando */
  isLoading: boolean;
  
  /** Erro se houver */
  error: Error | null;
  
  /** Se há mudanças não salvas nos valores custom */
  hasCustomChanges: boolean;
}

/**
 * Hook para gerenciar configurações duais (Lovable + Custom)
 * 
 * @param configId - ID único da configuração
 * @param lovableValues - Valores read-only do Lovable
 * @param defaultCustomValues - Valores padrão para custom
 * 
 * @example
 * ```tsx
 * const dualConfig = useDualConfig('supabase_config', lovableValues, defaultValues);
 * 
 * // Trocar modo
 * await dualConfig.setActiveMode('custom');
 * 
 * // Atualizar valor custom
 * dualConfig.setCustomValue('url', 'https://...');
 * ```
 */
export function useDualConfig(
  configId: string,
  lovableValues: Record<string, unknown> = {},
  defaultCustomValues: Record<string, unknown> = {}
): UseDualConfigResult {
  const [activeMode, setActiveModeState] = useState<'lovable' | 'custom'>('lovable');
  const [customValues, setCustomValues] = useState<Record<string, unknown>>(defaultCustomValues);
  const [savedCustomValues, setSavedCustomValues] = useState<Record<string, unknown>>(defaultCustomValues);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Carregar modo ativo e valores custom do banco
  useEffect(() => {
    loadDualConfig();
  }, [configId]);

  /**
   * Carregar configuração dual do banco
   */
  const loadDualConfig = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Carregar modo ativo
      const { data: modeData } = await supabase
        .from('vw_core_settings')
        .select('value')
        .eq('key', `${configId}_mode`)
        .eq('category', 'sistema')
        .single();

      if (modeData?.value?.mode) {
        setActiveModeState(modeData.value.mode);
      }

      // Carregar valores customizados
      const { data: customData } = await supabase
        .from('vw_core_settings')
        .select('value')
        .eq('key', `${configId}_custom`)
        .eq('category', 'sistema')
        .single();

      if (customData?.value) {
        setCustomValues(customData.value);
        setSavedCustomValues(customData.value);
      }
    } catch (err) {
      console.error('Error loading dual config:', err);
      setError(err instanceof Error ? err : new Error('Erro ao carregar configuração'));
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Trocar modo ativo
   */
  const setActiveMode = useCallback(async (mode: 'lovable' | 'custom') => {
    try {
      setError(null);

      // Salvar modo no banco
      const { error: saveError } = await supabase
        .from('vw_core_settings')
        .upsert({
          key: `${configId}_mode`,
          value: { mode },
          category: 'sistema'
        });

      if (saveError) throw saveError;

      setActiveModeState(mode);
      
      toast.success(
        mode === 'lovable' 
          ? 'Usando configurações do Lovable' 
          : 'Usando configurações customizadas'
      );

      // Se mudou para custom e não tem valores salvos, usar defaults
      if (mode === 'custom' && Object.keys(savedCustomValues).length === 0) {
        setCustomValues(defaultCustomValues);
      }
    } catch (err) {
      console.error('Error changing mode:', err);
      const error = err instanceof Error ? err : new Error('Erro ao trocar modo');
      setError(error);
      toast.error('Erro ao trocar modo de configuração');
      throw error;
    }
  }, [configId, savedCustomValues, defaultCustomValues]);

  /**
   * Atualizar um valor customizado (local)
   */
  const setCustomValue = useCallback((name: string, value: unknown) => {
    setCustomValues(prev => ({
      ...prev,
      [name]: value
    }));
  }, []);

  /**
   * Salvar valores customizados no banco
   */
  const saveCustomValues = useCallback(async () => {
    try {
      setError(null);

      const { error: saveError } = await supabase
        .from('vw_core_settings')
        .upsert({
          key: `${configId}_custom`,
          value: customValues,
          category: 'sistema'
        });

      if (saveError) throw saveError;

      setSavedCustomValues(customValues);
      toast.success('Configurações customizadas salvas!');
    } catch (err) {
      console.error('Error saving custom values:', err);
      const error = err instanceof Error ? err : new Error('Erro ao salvar');
      setError(error);
      toast.error('Erro ao salvar configurações customizadas');
      throw error;
    }
  }, [configId, customValues]);

  // Verificar se há mudanças não salvas
  const hasCustomChanges = JSON.stringify(customValues) !== JSON.stringify(savedCustomValues);

  return {
    activeMode,
    setActiveMode,
    lovableValues,
    customValues,
    setCustomValue,
    saveCustomValues,
    isLoading,
    error,
    hasCustomChanges
  };
}



