import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface UploadFileParams {
  dofLoteId: string;
  file: File;
  fileType: 'nota_fiscal' | 'dof' | 'romaneio';
}

export function useDofFileUpload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ dofLoteId, file, fileType }: UploadFileParams) => {
      // 1. Upload para storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${dofLoteId}/${fileType}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('dof-documents')
        .upload(fileName, file, {
          upsert: true,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      // 2. Pegar URL pública
      const { data: { publicUrl } } = supabase.storage
        .from('dof-documents')
        .getPublicUrl(fileName);

      // 3. Salvar registro no banco
      const { data, error } = await supabase
        .from('mod_erp_stock_dof_files')
        .upsert({
          dof_lote_id: dofLoteId,
          file_type: fileType,
          file_url: publicUrl,
          file_name: file.name,
          uploaded_by: (await supabase.auth.getUser()).data.user?.id,
        }, {
          onConflict: 'dof_lote_id,file_type'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-files'] });
      toast.success('Arquivo enviado com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao enviar arquivo');
    },
  });
}