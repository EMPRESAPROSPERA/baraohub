import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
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
      // 1. Upload para storage com sanitização do caminho e nome único
      const sanitize = (s: string) =>
        s
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9-_]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-+|-+$/g, '')
          .toLowerCase();

      const fileExt = file.name.split('.').pop()?.toLowerCase() || 'bin';
      const safeLote = sanitize(dofLoteId);
      const unique = Date.now().toString(36);
      const fileName = `${safeLote}/${fileType}-${unique}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('dof-documents')
        .upload(fileName, file, {
          upsert: true,
          contentType: file.type || 'application/octet-stream',
          cacheControl: '3600',
        });

      if (uploadError) throw uploadError;

      // 2. Pegar URL pública
      const { data: { publicUrl } } = supabase.storage
        .from('dof-documents')
        .getPublicUrl(fileName);

      // 3. Salvar registro no banco
      const { data, error } = await supabase
        .from(TABLES.DOF_FILES)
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