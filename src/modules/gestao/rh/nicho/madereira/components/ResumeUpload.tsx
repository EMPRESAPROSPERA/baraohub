import { useRef, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { FileText, Upload, X } from "lucide-react";

interface ResumeUploadProps {
  candidateId: string;
  currentResumeUrl?: string;
  onUploadSuccess: (url: string) => void;
}

export const ResumeUpload = ({ candidateId, currentResumeUrl, onUploadSuccess }: ResumeUploadProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('File selected:', file.name, 'Type:', file.type, 'Size:', file.size);

    // Validate file extension as fallback
    const fileExt = file.name.split('.').pop()?.toLowerCase();
    const allowedExtensions = ['pdf', 'doc', 'docx'];
    
    if (!fileExt || !allowedExtensions.includes(fileExt)) {
      toast({
        title: "Tipo de arquivo inválido",
        description: "Por favor, envie apenas arquivos PDF ou Word (.doc, .docx).",
        variant: "destructive"
      });
      return;
    }

    // Validate file type with more permissive check
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      // Sometimes PDFs have different MIME types
      'application/x-pdf',
      'application/acrobat',
      'applications/vnd.pdf',
      'text/pdf',
      'text/x-pdf'
    ];
    
    // Check both file type and extension
    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExt)) {
      console.log('File type not allowed:', file.type);
      toast({
        title: "Tipo de arquivo inválido",
        description: `Tipo de arquivo: ${file.type}. Por favor, envie apenas arquivos PDF ou Word (.doc, .docx).`,
        variant: "destructive"
      });
      return;
    }

    // Validate file size (max 10MB - increased limit)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "Arquivo muito grande",
        description: "O arquivo deve ter no máximo 10MB.",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);

    try {
      // Create file path
      const fileName = `${candidateId}_${Date.now()}.${fileExt}`;
      const filePath = `resumes/${fileName}`;

      console.log('Uploading file to:', filePath);

      // Upload file to Supabase Storage (resumes bucket)
      const { error: uploadError, data } = await supabase.storage
        .from('resumes')
        .upload(filePath, file);

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw uploadError;
      }

      console.log('Upload successful:', data);

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('resumes')
        .getPublicUrl(filePath);

      console.log('Public URL:', publicUrl);

      // Update candidate record with resume URL
      const { error: updateError } = await supabase
        .from('mod_rh_candidatos')
        .update({ resume_file_url: publicUrl })
        .eq('id', candidateId);

      if (updateError) {
        console.error('Database update error:', updateError);
        throw updateError;
      }

      onUploadSuccess(publicUrl);
      
      toast({
        title: "Currículo enviado",
        description: "O currículo foi enviado com sucesso."
      });
    } catch (error: unknown) {
      console.error('Full error:', error);
      toast({
        title: "Erro ao enviar currículo",
        description: error.message || "Erro desconhecido ao fazer upload",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveResume = async () => {
    try {
      const { error } = await supabase
        .from('mod_rh_candidatos')
        .update({ resume_file_url: null })
        .eq('id', candidateId);

      if (error) throw error;

      onUploadSuccess('');
      
      toast({
        title: "Currículo removido",
        description: "O currículo foi removido com sucesso."
      });
    } catch (error: unknown) {
      toast({
        title: "Erro ao remover currículo",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-4">
      <Label>Currículo</Label>
      
      {currentResumeUrl ? (
        <div className="flex items-center gap-2 p-3 border rounded-lg">
          <FileText className="w-5 h-5 text-blue-500" />
          <span className="flex-1 text-sm">Currículo anexado</span>
          <Button variant="outline" size="sm" asChild>
            <a href={currentResumeUrl} target="_blank" rel="noopener noreferrer">
              Visualizar
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRemoveResume}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={handleFileUpload}
            className="hidden"
            disabled={isUploading}
          />
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="w-full"
          >
            <Upload className="w-4 h-4 mr-2" />
            {isUploading ? 'Enviando...' : 'Enviar Currículo'}
          </Button>
          <p className="text-xs text-muted-foreground">
            Formatos aceitos: PDF, DOC, DOCX (máx. 10MB)
          </p>
        </div>
      )}
    </div>
  );
};