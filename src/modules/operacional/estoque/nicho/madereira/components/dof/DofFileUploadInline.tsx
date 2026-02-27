import { useRef, useState } from 'react';
import { Check, FileText, Upload, X } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Label } from '@/core/ui/library/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface DofFileUploadInlineProps {
  label: string;
  fileType: 'dof' | 'nota_fiscal' | 'romaneio';
  required?: boolean;
  onFileUploaded: (url: string) => void;
  tempDofNumber: string; // Para path temporário antes de ter dof_lote_id
}

export function DofFileUploadInline({ 
  label, 
  fileType, 
  required, 
  onFileUploaded,
  tempDofNumber 
}: DofFileUploadInlineProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploaded(false);
      handleUpload(file);
    }
  };

  const handleUpload = async (file: File) => {
    setUploading(true);

    try {
      // Sanitize path and generate a unique name to avoid "Invalid key" errors
      const sanitize = (s: string) =>
        s
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '') // remove diacritics
          .replace(/[^a-zA-Z0-9-_]/g, '-') // keep safe chars
          .replace(/-+/g, '-')
          .replace(/^-+|-+$/g, '')
          .toLowerCase();

      const fileExt = file.name.split('.').pop()?.toLowerCase() || 'bin';
      const base = sanitize(`temp_${tempDofNumber || Date.now()}`);
      const unique = Date.now().toString(36);
      const filePath = `temp/${base}/${fileType}-${unique}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('dof-documents')
        .upload(filePath, file, {
          upsert: true,
          contentType: file.type || 'application/octet-stream',
          cacheControl: '3600',
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('dof-documents')
        .getPublicUrl(filePath);

      setUploaded(true);
      onFileUploaded(publicUrl);
      toast.success(`${label} enviado com sucesso!`);
    } catch (error: unknown) {
      console.error('Erro upload:', error);
      toast.error(`Erro ao enviar ${label}: ${error.message || 'Falha no upload'}`);
      setUploaded(false);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setUploaded(false);
    onFileUploaded('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        {label} {required && <span className="text-destructive">*</span>}
        {uploaded && <Check className="h-4 w-4 text-green-600" />}
      </Label>
      
      <div className="flex gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={handleFileSelect}
          className="hidden"
          id={`file-inline-${fileType}`}
        />
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex-1"
        >
          <FileText className="h-4 w-4 mr-2" />
          {selectedFile ? selectedFile.name : 'Selecionar arquivo'}
        </Button>

        {uploading && (
          <span className="text-xs text-muted-foreground self-center">Enviando...</span>
        )}

        {selectedFile && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRemove}
            disabled={uploading}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {uploaded && (
        <p className="text-xs text-green-600">
          Arquivo enviado com sucesso!
        </p>
      )}
    </div>
  );
}
