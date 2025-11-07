
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface Proposal {
  id: string;
  title: string;
  description?: string;
  value: number;
  negocio_id?: string;
  deal_id?: string; // Legacy field for compatibility
  user_id: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected';
  sent_date?: string;
  webhook_url?: string;
  created_at: string;
  updated_at: string;
}

export const useProposals = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['proposals', user?.id],
    queryFn: async () => {
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('proposals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform data to match the Proposal interface
      return (data || []).map(proposal => ({
        ...proposal,
        deal_id: proposal.negocio_id, // Map negocio_id to deal_id for compatibility
      })) as Proposal[];
    },
    enabled: !!user,
  });
};

export const useCreateProposal = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (proposal: Omit<Proposal, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('proposals')
        .insert([{
          ...proposal,
          user_id: user.id,
          negocio_id: proposal.deal_id || proposal.negocio_id, // Handle both legacy and new field names
        }])
        .select()
        .single();

      if (error) throw error;

      return {
        ...data,
        deal_id: data.negocio_id, // Map back for compatibility
      } as Proposal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({
        title: "Proposta criada com sucesso!",
        description: "A proposta foi adicionada ao sistema.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar proposta",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useUpdateProposal = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Proposal> & { id: string }) => {
      const { data, error } = await supabase
        .from('proposals')
        .update({
          ...updates,
          negocio_id: updates.deal_id || updates.negocio_id, // Handle both field names
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      return {
        ...data,
        deal_id: data.negocio_id, // Map back for compatibility
      } as Proposal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({
        title: "Proposta atualizada com sucesso!",
        description: "As alterações foram salvas.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar proposta",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useDeleteProposal = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (proposalId: string) => {
      const { error } = await supabase
        .from('proposals')
        .delete()
        .eq('id', proposalId);

      if (error) throw error;

      return proposalId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({
        title: "Proposta excluída com sucesso!",
        description: "A proposta foi removida do sistema.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir proposta",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};
