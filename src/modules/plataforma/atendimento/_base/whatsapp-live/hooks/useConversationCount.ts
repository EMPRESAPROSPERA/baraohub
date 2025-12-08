import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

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
        let totalCount = 0;
        let page = 0;
        const pageSize = 1000;
        let hasMore = true;

        while (hasMore && isMounted) {
          // Construir query base
          let query = supabase
            .from('mod_comercial_atendimento_chat_conversations')
            .select('id', { count: 'exact', head: true })
            .eq('wa_instance_name', instance);

          // Aplicar filtros
          if (filters?.hasLastMessage) {
            query = query
              .not('conv_last_message', 'is', null)
              .neq('conv_last_message', '');
          }

          if (filters?.category) {
            query = query.eq('conversation_category', filters.category);
          }

          if (filters?.conv_status) {
            query = query.eq('status', filters.conv_status);
          }

          if (filters?.assignedTo) {
            if (filters.assignedTo === 'unassigned') {
              query = query.is('assigned_to', null);
            } else {
              query = query.eq('assigned_to', filters.assignedTo);
            }
          }

          // Aplicar paginação
          query = query.range(page * pageSize, (page + 1) * pageSize - 1);

          const { count, error } = await query;

          if (error) {
            throw new Error(`Erro ao buscar contagem: ${error.msg_content}`);
          }

          if (!isMounted) return;

          const pageCount = count || 0;
          totalCount += pageCount;
          
          // Se retornou menos que pageSize, não há mais páginas
          hasMore = pageCount === pageSize;
          page++;

          console.log(`📊 [useConversationCount] Página ${page}: ${pageCount} conversas (Total: ${totalCount})`);
        }

        if (isMounted) {
          setResult({
            success: true,
            count: totalCount
          });
        }

      } catch (error: any) {
        if (isMounted) {
          setResult({
            success: false,
            count: 0,
            error: error.msg_content || 'Erro ao calcular contagem'
          });
        }
      }
    }

    fetchCount();

    return () => {
      isMounted = false;
    };
  }, [instance, filters?.hasLastMessage, filters?.category, filters?.conv_status, filters?.assignedTo]);

  return result;
}
