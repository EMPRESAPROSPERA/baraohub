import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";

export interface ConversationCountResult {
  success: boolean;
  count: number;
  error?: string;
}

/**
 * Hook para calcular contagem otimizada de conversas com filtros aplicados
 * Usa paginação para evitar limite de 1000 registros do Supabase
 */
export function useConversationCount(instance: string, filters?: {
  hasLastMessage?: boolean;
  category?: string;
  status?: string;
  assignedTo?: string;
}): ConversationCountResult {
  const [result, setResult] = useState<ConversationCountResult>({
    success: false,
    count: 0
  });

  useEffect(() => {
    if (!instance) {
      setResult({ success: false, count: 0, error: 'Instância não fornecida' });
      return;
    }

    let isMounted = true;

    async function fetchCount() {
      try {
        // Construir query base com count exato (não precisa paginar para contar)
        let query = supabase
          .from(TABLES.CHAT_CONVERSATIONS)
          .select('*', { count: 'exact', head: true })
          .eq('wa_instance_name', instance);

        // Aplicar filtros
        if (filters?.hasLastMessage) {
          query = query
            .not('conv_last_message', 'is', null)
            .neq('conv_last_message', '');
        }

        if (filters?.category) {
          query = query.eq('conv_category', filters.category);
        }

        if (filters?.status) {
          query = query.eq('conv_status', filters.status);
        }

        if (filters?.assignedTo) {
          if (filters.assignedTo === 'unassigned') {
            query = query.is('conv_assigned_to', null);
          } else {
            query = query.eq('conv_assigned_to', filters.assignedTo);
          }
        }

        const { count, error } = await query;

        if (error) {
          throw new Error(`Erro ao buscar contagem: ${error.message}`);
        }

        if (!isMounted) return;

        const totalCount = count || 0;
        console.log(`📊 [useConversationCount] Contagem total: ${totalCount} conversas`);

        if (isMounted) {
          setResult({
            success: true,
            count: totalCount
          });
        }

      } catch (error: unknown) {
        if (isMounted) {
          setResult({
            success: false,
            count: 0,
            error: (error as unknown).message || 'Erro ao calcular contagem'
          });
        }
      }
    }

    fetchCount();

    return () => {
      isMounted = false;
    };
  }, [instance, filters?.hasLastMessage, filters?.category, filters?.status, filters?.assignedTo]);

  return result;
}
