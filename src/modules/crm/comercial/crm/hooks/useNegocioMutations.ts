
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { NegociosService, CreateNegocioData, UpdateNegocioData } from '../services/negociosService';
import { useToast } from "@/core/ui/hooks/useToast";
import { debug } from '@/core/modules/debug-control';

export const useCreateNegocio = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (data: CreateNegocioData) => NegociosService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      toast({
        title: "Sucesso",
        description: "Negócio criado com sucesso.",
      });
    },
    onError: (error) => {
      console.error('Erro ao criar negócio:', error);
      toast({
        title: "Erro",
        description: "Não foi possível criar o negócio.",
        variant: "destructive",
      });
    },
  });
};

export const useUpdateNegocio = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & UpdateNegocioData) => 
      NegociosService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      toast({
        title: "Sucesso",
        description: "Negócio atualizado com sucesso.",
      });
    },
    onError: (error) => {
      console.error('Erro ao atualizar negócio:', error);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o negócio.",
        variant: "destructive",
      });
    },
  });
};

export const useDeleteNegocio = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (id: string) => NegociosService.delete(id),
    onSuccess: (_, deletedId) => {
      debug.dealContext('✅ Negócio deletado com sucesso, invalidando queries', { 
        deletedId,
        timestamp: new Date().toISOString()
      });
      
      // Invalidar todas as queries relacionadas a negócios
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      queryClient.invalidateQueries({ queryKey: ['negocios-list'] });
      queryClient.invalidateQueries({ queryKey: ['funnel-with-negocios-stages'] });
      queryClient.invalidateQueries({ queryKey: ['negocio-details'] });
      
      // Remover do cache específico se existir
      queryClient.removeQueries({ queryKey: ['negocio-details', deletedId] });
      
      toast({
        title: "Sucesso",
        description: "Negócio excluído com sucesso.",
      });
    },
    onError: (error) => {
      debug.dealContext('❌ Erro ao deletar negócio', error);
      toast({
        title: "Erro",
        description: "Erro ao deletar negócio",
        variant: "destructive",
      });
    },
  });
};

export const useBulkDeleteNegocios = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (ids: string[]) => NegociosService.bulkDelete(ids),
    onSuccess: (_, ids) => {
      debug.dealContext('✅ Negócios deletados em lote, invalidando queries', { 
        ids,
        totalDeletados: ids.length,
        timestamp: new Date().toISOString()
      });
      
      // Invalidar todas as queries relacionadas a negócios
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      queryClient.invalidateQueries({ queryKey: ['negocios-list'] });
      queryClient.invalidateQueries({ queryKey: ['funnel-with-negocios-stages'] });
      queryClient.invalidateQueries({ queryKey: ['negocio-details'] });
      
      // Remover do cache específico para cada negócio deletado
      ids.forEach(id => {
        queryClient.removeQueries({ queryKey: ['negocio-details', id] });
      });
      
      toast({
        title: "Sucesso",
        description: `${ids.length} negócio${ids.length > 1 ? 's' : ''} excluído${ids.length > 1 ? 's' : ''} com sucesso.`,
      });
    },
    onError: (error) => {
      debug.dealContext('❌ Erro ao deletar negócios em lote', error);
      toast({
        title: "Erro",
        description: "Erro ao deletar negócios em lote",
        variant: "destructive",
      });
    },
  });
};

export const useNegocioMutations = () => {
  const createNegocio = useCreateNegocio();
  const updateNegocio = useUpdateNegocio();
  const deleteNegocio = useDeleteNegocio();
  const bulkDeleteNegocios = useBulkDeleteNegocios();

  return {
    createNegocio,
    updateNegocio,
    deleteNegocio,
    bulkDeleteNegocios,
  };
};

