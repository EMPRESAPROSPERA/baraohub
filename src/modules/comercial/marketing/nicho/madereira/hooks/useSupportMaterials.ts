import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

export interface SupportMaterial {
  id: string;
  title: string;
  description?: string;
  file_url: string;
  file_name: string;
  file_size?: number;
  file_type: string;
  category: string;
  tags: string[];
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CreateMaterialData {
  title: string;
  description?: string;
  category: string;
  tags: string[];
  file: File;
}

export const useSupportMaterials = () => {
  return useQuery({
    queryKey: ['support-materials'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_marketing_support_materials')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as SupportMaterial[];
    }
  });
};

export const useCreateSupportMaterial = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateMaterialData) => {
      // Upload do arquivo
      const fileExt = data.file.name.split('.').pop();
      const fileName = `materiais-apoio/${Date.now()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('support-materials')
        .upload(fileName, data.file);

      if (uploadError) throw uploadError;

      // Obter URL pública
      const { data: { publicUrl } } = supabase.storage
        .from('support-materials')
        .getPublicUrl(uploadData.path);

      // Salvar no banco
      const { data: material, error: dbError } = await supabase
        .from('vw_mod_marketing_support_materials')
        .insert({
          title: data.title,
          description: data.description || null,
          file_url: publicUrl,
          file_name: data.file.name,
          file_size: data.file.size,
          file_type: data.file.type,
          category: data.category,
          tags: data.tags
        })
        .select()
        .single();

      if (dbError) throw dbError;
      return material;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-materials'] });
      toast({
        title: "Sucesso",
        description: "Material adicionado com sucesso!",
      });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao adicionar material",
        variant: "destructive",
      });
    }
  });
};

export const useDeleteSupportMaterial = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('vw_mod_marketing_support_materials')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-materials'] });
      toast({
        title: "Material removido",
        description: "O material foi removido com sucesso.",
      });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao remover material",
        variant: "destructive",
      });
    }
  });
};

export const useUpdateSupportMaterial = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<SupportMaterial> }) => {
      const { error } = await supabase
        .from('vw_mod_marketing_support_materials')
        .update(data)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-materials'] });
      toast({
        title: "Material atualizado",
        description: "O material foi atualizado com sucesso.",
      });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar material",
        variant: "destructive",
      });
    }
  });
};
