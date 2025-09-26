import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Upload, FileText, X } from "lucide-react";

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

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Tipo de arquivo inválido",
        description: "Por favor, envie apenas arquivos PDF ou Word (.doc, .docx).",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Arquivo muito grande",
        description: "O arquivo deve ter no máximo 5MB.",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);

    try {
      // Create file path
      const fileExt = file.name.split('.').pop();
      const fileName = `${candidateId}_${Date.now()}.${fileExt}`;
      const filePath = `resumes/${fileName}`;

      // Upload file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('product-images') // Using existing bucket, in a real app you'd create a 'resumes' bucket
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath);

      // Update candidate record with resume URL
      const { error: updateError } = await supabase
        .from('candidates')
        .update({ resume_file_url: publicUrl })
        .eq('id', candidateId);

      if (updateError) throw updateError;

      onUploadSuccess(publicUrl);
      
      toast({
        title: "Currículo enviado",
        description: "O currículo foi enviado com sucesso."
      });
    } catch (error: any) {
      toast({
        title: "Erro ao enviar currículo",
        description: error.message,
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
        .from('candidates')
        .update({ resume_file_url: null })
        .eq('id', candidateId);

      if (error) throw error;

      onUploadSuccess('');
      
      toast({
        title: "Currículo removido",
        description: "O currículo foi removido com sucesso."
      });
    } catch (error: any) {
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
            Formatos aceitos: PDF, DOC, DOCX (máx. 5MB)
          </p>
        </div>
      )}
    </div>
  );
};