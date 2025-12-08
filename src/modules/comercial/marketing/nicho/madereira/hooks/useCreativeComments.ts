
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { CreativeComment } from "../types/creative";

export const useCreativeComments = (creativeId: string) => {
  return useQuery({
    queryKey: ['creative-comments', creativeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('creative_comments')
        .select(`
          *,
          profiles:user_id (
            first_name,
            last_name,
            email
          )
        `)
        .eq('creative_id', creativeId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!creativeId
  });
};

export const useCreateComment = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ creativeId, comment }: { creativeId: string; comment: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('creative_comments')
        .insert([{
          creative_id: creativeId,
          user_id: user.id,
          comment
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, { creativeId }) => {
      queryClient.invalidateQueries({ queryKey: ['creative-comments', creativeId] });
      toast({
        title: "Comentário adicionado",
        description: "Seu comentário foi adicionado com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao adicionar comentário",
        description: error.message,
        variant: "destructive",
      });
    }
  });
};

export const useDeleteComment = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await supabase
        .from('creative_comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['creative-comments'] });
      toast({
        title: "Comentário removido",
        description: "O comentário foi removido com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao remover comentário",
        description: error.message,
        variant: "destructive",
      });
    }
  });
};
