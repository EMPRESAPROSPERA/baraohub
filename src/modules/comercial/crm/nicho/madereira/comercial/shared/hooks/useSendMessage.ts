import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

interface SendMessagePayload {
  conversation_id: string;
  content: string;
  phone: string;
  lead_name?: string;
}

export const useSendMessage = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SendMessagePayload) => {
      // Primeiro gravar no banco
      const { data: message, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: payload.conversation_id,
          direction: 'out',
          content: payload.content,
          author_role: 'agent'
        })
        .select()
        .single();

      if (error) throw error;

      // Depois enviar via Evolution API
      const { data: response, error: sendError } = await supabase.functions.invoke('evolution-send-message', {
        body: {
          conversation_id: payload.conversation_id,
          phone: payload.phone,
          message: payload.content,
          lead_name: payload.lead_name
        }
      });

      if (sendError) throw sendError;
      return { message, response };
    },
    onSuccess: () => {
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      
      toast({
        title: "Mensagem enviada",
        description: "Sua mensagem foi enviada com sucesso."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao enviar mensagem.",
        variant: "destructive"
      });
    }
  });
};