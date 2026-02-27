/**
 * Hook para atualizar um lead/deal comercial
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface UpdateLeadInput {
  leadId: string;
  title?: string;
  description?: string | null;
  value?: number | null;
  priority?: 'low' | 'medium' | 'high' | null;
  stage?: string;
  assigned_to?: string;
  client_data?: unknown;
  estimated_close_date?: string | null;
  tags?: string[] | null;
  type?: string | null;
  related_pj_id?: string;
  attributes?: unknown[];
}

export const useUpdateLead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateLeadInput) => {
      const { leadId, attributes, ...rest } = input;

      console.log('[useUpdateLead] 🔄 Atualizando lead:', {
        leadId,
        rest
      });

      const { data, error } = await supabase
        .from('vw_mod_comercial_crm_deals')
        .update({
          ...rest,
          updated_at: new Date().toISOString()
        })
        .eq('id', leadId)
        .select()
        .single();

      if (error) {
        console.error('[useUpdateLead] ❌ Erro ao atualizar lead:', error);
        throw error;
      }

      // Se houver atributos dinâmicos, salvá-los
      if (attributes && attributes.length > 0) {
        // Primeiro remover os antigos para este contato (simplificado para MVP)
        // Nota: Idealmente faríamos um upsert/delta
        await supabase
          .from('mod_crm.contact_attributes')
          .delete()
          .eq('contact_id', leadId);

        const attributesToInsert = attributes.map(attr => ({
          contact_id: leadId,
          attr_type: attr.attr_type,
          attr_label: attr.attr_label,
          attr_value: attr.attr_value,
          is_primary: attr.is_primary || false,
        }));

        await supabase
          .from('mod_crm.contact_attributes')
          .insert(attributesToInsert);
      }

      if (error) {
        console.error('[useUpdateLead] ❌ Erro ao atualizar lead:', error);
        throw error;
      }

      console.log('[useUpdateLead] ✅ Lead atualizado:', data);
      return data;
    },
    onSuccess: (data) => {
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['commercial-leads'] });
      
      toast.success('Lead atualizado com sucesso!');
    },
    onError: (error: unknown) => {
      console.error('[useUpdateLead] ❌ Erro:', error);
      toast.error(error?.message || 'Erro ao atualizar lead');
    }
  });
};

