import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { useToast } from "@/core/ui/hooks/useToast";

export interface ApiKey {
  id: string;
  key_name: string;
  api_key: string;
  is_active: boolean;
  created_at: string;
  last_used_at: string | null;
  description: string | null;
}

export const useApiKeys = () => {
  return useQuery({
    queryKey: ['api-keys'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('api_keys')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as ApiKey[];
    },
  });
};

export const useCreateApiKey = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: { key_name: string; description?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Gerar chave API
      const { data: apiKeyGenerated, error: keyError } = await supabase
        .rpc('generate_api_key');

      if (keyError) throw keyError;

      const { data, error } = await supabase
        .from('api_keys')
        .insert({
          user_id: user.id,
          key_name: params.key_name,
          api_key: apiKeyGenerated,
          description: params.description,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
      toast({
        title: "Chave API criada!",
        description: "A nova chave API foi gerada com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar chave API",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useToggleApiKey = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: { id: string; is_active: boolean }) => {
      const { data, error } = await supabase
        .from('api_keys')
        .update({ is_active: params.is_active })
        .eq('id', params.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
      toast({
        title: data.is_active ? "Chave ativada!" : "Chave desativada!",
        description: `A chave API foi ${data.is_active ? 'ativada' : 'desativada'} com sucesso.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao alterar status da chave",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useDeleteApiKey = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('api_keys')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
      toast({
        title: "Chave removida!",
        description: "A chave API foi removida com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao remover chave",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};