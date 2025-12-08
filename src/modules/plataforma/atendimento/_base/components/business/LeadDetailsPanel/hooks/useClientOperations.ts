/**
 * Hook privado para operações CRUD de cliente
 */
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface CreateClientParams {
  name: string;
  email?: string;
  document?: string;
  pf: boolean;
  pj: boolean;
  userId?: string;
}

interface UpdateClientParams {
  clientId: string;
  name?: string;
  email?: string;
  document?: string;
  pf?: boolean;
  pj?: boolean;
}

export const useClientOperations = () => {
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const createClient = async (params: CreateClientParams) => {
    setIsCreating(true);
    
    try {
      // Obter user_id
      const { data: auth } = await (supabase as any).auth.getUser();
      const currentUserId = auth?.user?.id || null;
      
      const { data: integration } = await (supabase as any)
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('user_id')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
        
      const userId = params.userId || currentUserId || integration?.conv_owner_id;

      const { data, error } = await (supabase as any)
        .from('mod_comercial_atendimento_clients')
        .insert({
          user_id: userId,
          name: params.name.trim(),
          email: params.email?.trim() || null,
          document: params.document?.trim() || null,
          pf: params.pf,
          pj: params.pj,
        })
        .select('id, name, email, document, pf, pj')
        .single();

      if (error) throw error;
      
      toast.success('Cliente criado com sucesso!');
      return data;
    } catch (error) {
      console.error('Erro ao criar cliente:', error);
      toast.error('Erro ao criar cliente');
      throw error;
    } finally {
      setIsCreating(false);
    }
  };

  const updateClient = async (params: UpdateClientParams) => {
    setIsUpdating(true);
    
    try {
      const updatePayload: any = {
        updated_at: new Date().toISOString(),
      };
      
      if (params.name) updatePayload.name = params.name.trim();
      if (params.email !== undefined) updatePayload.email = params.email?.trim() || null;
      if (params.document !== undefined) updatePayload.document = params.document?.trim() || null;
      if (params.pf !== undefined) updatePayload.pf = params.pf;
      if (params.pj !== undefined) updatePayload.pj = params.pj;

      const { data, error } = await (supabase as any)
        .from('mod_comercial_atendimento_clients')
        .update(updatePayload)
        .eq('id', params.clientId)
        .select('id, name, email, document, pf, pj')
        .single();

      if (error) throw error;
      
      toast.success('Cliente atualizado com sucesso!');
      return data;
    } catch (error) {
      console.error('Erro ao atualizar cliente:', error);
      toast.error('Erro ao atualizar cliente');
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  const linkClientToConversation = async (conversationId: string, clientId: string) => {
    try {
      const { error } = await (supabase as any)
        .from('mod_comercial_atendimento_chat_conversations')
        .update({ 
          client_id: clientId, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', conversationId);

      if (error) throw error;
      
      return true;
    } catch (error) {
      console.error('Erro ao vincular cliente:', error);
      toast.error('Erro ao vincular cliente à conversa');
      throw error;
    }
  };

  return {
    createClient,
    updateClient,
    linkClientToConversation,
    isCreating,
    isUpdating,
  };
};

