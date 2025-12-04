import { useState, useRef } from 'react';
import { Upload, FileText, Check, X } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Label } from '@/core/ui/library/label';
import { useDofFileUpload } from '../../hooks/useDofFileUpload';

interface DofFileUploadProps {
  dofLoteId: string;
  fileType: 'nota_fiscal' | 'dof' | 'romaneio';
  label: string;
  required?: boolean;
  onUploaded?: () => void;
}

export function DofFileUpload({ dofLoteId, fileType, label, required, onUploaded }: DofFileUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploaded, setUploaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadMutation = useDofFileUpload();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploaded(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !dofLoteId) return;

    await uploadMutation.mutateAsync({
      dofLoteId,
      file: selectedFile,
      fileType,
    });
    
    setUploaded(true);
    onUploaded?.();
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setUploaded(false);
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
          id={`file-${fileType}`}
        />
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadMutation.isPending}
          className="flex-1"
        >
          <FileText className="h-4 w-4 mr-2" />
          {selectedFile ? selectedFile.name : 'Selecionar arquivo'}
        </Button>

        {selectedFile && !uploaded && (
          <Button
            type="button"
            size="sm"
            onClick={handleUpload}
            disabled={uploadMutation.isPending}
            className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90"
          >
            <Upload className="h-4 w-4 mr-2" />
            {uploadMutation.isPending ? 'Enviando...' : 'Enviar'}
          </Button>
        )}

        {selectedFile && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRemove}
            disabled={uploadMutation.isPending}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {selectedFile && !uploaded && (
        <p className="text-xs text-muted-foreground">
          Arquivo selecionado. Clique em "Enviar" para fazer upload.
        </p>
      )}
      {uploaded && (
        <p className="text-xs text-green-600">
          Arquivo enviado com sucesso!
        </p>
      )}
    </div>
  );
}