/**
 * Hook privado para gerenciar anexos de arquivo
 */
import { useCallback } from 'react';
import { useFileUpload } from '@/modules/crm/comercial/atendimento/hooks/useFileUpload';
import { toast } from 'sonner';

interface UploadedAttachment {
  type: 'image' | 'video' | 'audio' | 'document';
  name: string;
  url: string;
  size: number;
  mimeType: string;
}

export const useFileAttachments = () => {
  const { uploadFile } = useFileUpload();

  const handleFileSelect = useCallback((
    event: React.ChangeEvent<HTMLInputElement>,
    setAttachments: React.Dispatch<React.SetStateAction<File[]>>
  ) => {
    const files = event.target.files;
    if (files) {
      const newFiles = Array.from(files);
      setAttachments(prev => [...prev, ...newFiles]);
    }
  }, []);

  const handleRemoveAttachment = useCallback((
    index: number,
    setAttachments: React.Dispatch<React.SetStateAction<File[]>>
  ) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  }, []);

  const uploadAttachments = useCallback(async (attachments: File[]): Promise<UploadedAttachment[]> => {
    if (attachments.length === 0) return [];
    
    const uploadedAttachments: UploadedAttachment[] = [];
    
    for (const file of attachments) {
      try {
        const fileUrl = await uploadFile(file);
        if (fileUrl) {
          uploadedAttachments.push({
            type: file.type.startsWith('image/') ? 'image' : 
                  file.type.startsWith('video/') ? 'video' :
                  file.type.startsWith('audio/') ? 'audio' : 'document',
            name: file.name,
            url: fileUrl,
            size: file.size,
            mimeType: file.type
          });
        }
      } catch (error) {
        console.error('Erro ao fazer upload:', error);
        toast.error(`Erro ao enviar arquivo ${file.name}`);
      }
    }
    
    return uploadedAttachments;
  }, [uploadFile]);

  return {
    handleFileSelect,
    handleRemoveAttachment,
    uploadAttachments,
  };
};

