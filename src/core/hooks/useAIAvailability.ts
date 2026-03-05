import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type AIAvailabilityStatus = {
  isAvailable: boolean;
  isLoading: boolean;
  error: Error | null;
  config: {
    feature_code: string;
    model_name: string;
    provider_name: string;
  } | null;
};

/**
 * Verifica se uma determinada funcionalidade do sistema possui um agente de IA 
 * configurado e ativo pelo administrador.
 * 
 * @param featureCode O código da feature na tabela `core.ai_features`
 * @returns Um objeto com o status da disponibilidade
 */
export function useAIAvailability(featureCode: string): AIAvailabilityStatus {
  const [status, setStatus] = useState<AIAvailabilityStatus>({
    isAvailable: false,
    isLoading: true,
    error: null,
    config: null,
  });

  useEffect(() => {
    async function checkAvailability() {
      try {
        const { data, error } = await supabase
          .from('vw_ai_prompts')
          .select('feature_code, model_name, provider_name')
          .eq('feature_code', featureCode)
          .eq('prompt_is_active', true)
          .eq('provider_is_active', true)
          .maybeSingle();

        if (error) throw error;

        setStatus({
          isAvailable: !!data,
          isLoading: false,
          error: null,
          config: data || null,
        });
      } catch (err: any) {
        setStatus({
          isAvailable: false,
          isLoading: false,
          error: err,
          config: null,
        });
      }
    }

    if (featureCode) {
      checkAvailability();
    } else {
      setStatus(prev => ({ ...prev, isLoading: false, isAvailable: false }));
    }
  }, [featureCode]);

  return status;
}
