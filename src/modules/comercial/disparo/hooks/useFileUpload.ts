
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

export const useFileUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  const uploadFile = async (file: File, folder?: string): Promise<string | null> => {
    console.log('useFileUpload: Iniciando upload do arquivo:', file.name);
    setIsUploading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      // Criar nome único para o arquivo
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${folder || 'general'}/${Date.now()}.${fileExt}`;

      console.log('useFileUpload: Fazendo upload para:', fileName);
      
      const { data, error } = await supabase.storage
        .from('mass-dispatch-media')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        console.error('useFileUpload: Erro no upload:', error);
        throw error;
      }

      // Obter URL pública do arquivo
      const { data: { publicUrl } } = supabase.storage
        .from('mass-dispatch-media')
        .getPublicUrl(data.path);

      console.log('useFileUpload: Upload concluído. URL:', publicUrl);
      return publicUrl;

    } catch (error: any) {
      console.error('useFileUpload: Erro:', error);
      toast({
        title: "Erro no upload",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const deleteFile = async (filePath: string): Promise<boolean> => {
    console.log('useFileUpload: Deletando arquivo:', filePath);
    
    try {
      const { error } = await supabase.storage
        .from('mass-dispatch-media')
        .remove([filePath]);

      if (error) {
        console.error('useFileUpload: Erro ao deletar:', error);
        throw error;
      }

      console.log('useFileUpload: Arquivo deletado com sucesso');
      return true;
    } catch (error: any) {
      console.error('useFileUpload: Erro:', error);
      toast({
        title: "Erro ao deletar arquivo",
        description: error.message,
        variant: "destructive",
      });
      return false;
    }
  };

  return { uploadFile, deleteFile, isUploading };
};


