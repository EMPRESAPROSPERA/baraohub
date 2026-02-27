import { useCallback, useRef, useState } from 'react';
import { Check, CloudUpload, FileText, Loader2, Trash2, Upload, X } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Label } from '@/core/ui/library/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/core/ui/utils';

interface MultiFileUploadProps {
  label: string;
  fileType: 'dof' | 'nota_fiscal' | 'romaneio';
  required?: boolean;
  value?: string[]; // Array de URLs
  onFilesChange: (urls: string[]) => void;
  tempDofNumber: string;
}

export function MultiFileUpload({ 
  label, 
  fileType, 
  required, 
  value = [],
  onFilesChange,
  tempDofNumber 
}: MultiFileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    const uploadedUrls: string[] = [];
    const errors: string[] = [];

    // Processar uploads sequencialmente para evitar gargalos
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const url = await uploadSingleFile(file);
        if (url) uploadedUrls.push(url);
      } catch (error: unknown) {
        console.error('Erro ao enviar arquivo:', file.name, error);
        errors.push(file.name);
      }
    }

    if (uploadedUrls.length > 0) {
      onFilesChange([...value, ...uploadedUrls]);
      toast.success(`${uploadedUrls.length} arquivo(s) enviado(s) com sucesso!`);
    }

    if (errors.length > 0) {
      toast.error(`Falha ao enviar: ${errors.join(', ')}`);
    }

    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadSingleFile = async (file: File): Promise<string> => {
    // Sanitize path
    const sanitize = (s: string) =>
      s.normalize('NFKD')
       .replace(/[\u0300-\u036f]/g, '')
       .replace(/[^a-zA-Z0-9-_]/g, '-')
       .replace(/-+/g, '-')
       .toLowerCase();

    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'bin';
    const base = sanitize(`temp_${tempDofNumber || Date.now()}`);
    const unique = Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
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

    return publicUrl;
  };

  const handleRemove = (urlToRemove: string) => {
    onFilesChange(value.filter(url => url !== urlToRemove));
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [value]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  // Helper para mostrar nome amigável do arquivo
  const getFileName = (url: string, index: number) => {
    try {
      const parts = url.split('/');
      const lastPart = parts[parts.length - 1];
      // remove uniquely generated part usually at the end or sanitized name
      // Simple display: "Arquivo {index + 1}" or try decode
      return decodeURIComponent(lastPart).split('-').slice(2).join('-') || `Arquivo ${index + 1}`;
    } catch {
      return `Arquivo ${index + 1}`;
    }
  };

  return (
    <div className="space-y-3">
      <Label className="flex items-center gap-2 font-semibold text-sm">
        {label} {required && <span className="text-destructive">*</span>}
        {value.length > 0 && <span className="bg-green-100 text-green-700 text-[10px] px-2 py-0.5 rounded-full font-bold">{value.length} Anexado(s)</span>}
      </Label>
      
      {/* Upload Area */}
      <div 
        className={cn(
            "relative group border-2 border-dashed rounded-lg p-6 transition-all duration-200 text-center cursor-pointer",
            isDragOver ? "border-primary bg-primary/5 scale-[1.01]" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50",
            uploading && "opacity-50 pointer-events-none"
        )}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => handleFiles(e.target.files)}
          multiple // Permite múltiplos arquivos
          className="hidden"
        />
        
        <div className="flex flex-col items-center justify-center gap-2 pointer-events-none">
          <div className={cn("p-3 rounded-full bg-background shadow-sm transition-transform duration-300 group-hover:scale-110", isDragOver ? "text-primary ring-2 ring-primary/20" : "text-muted-foreground")}>
            {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <CloudUpload className="h-6 w-6" />}
          </div>
          <div className="space-y-1">
             <p className="text-sm font-medium text-foreground">
                {uploading ? "Enviando..." : "Clique ou arraste arquivos aqui"}
             </p>
             <p className="text-xs text-muted-foreground">
                Suporta PDF, JPG, PNG (Múltiplos arquivos)
             </p>
          </div>
        </div>
      </div>

      {/* File List */}
      {value.length > 0 && (
        <div className="grid gap-2 grid-cols-1 sm:grid-cols-2">
            {value.map((url, idx) => (
                <div key={url} className="flex items-center justify-between p-2 pl-3 bg-muted/40 border border-border rounded-md group hover:bg-muted transition-colors">
                    <div className="flex items-center gap-2 overflow-hidden">
                        <div className="shrink-0 p-1.5 bg-background rounded-md border border-border">
                             <FileText className="h-4 w-4 text-blue-600" />
                        </div>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium truncate hover:underline text-foreground">
                           {getFileName(url, idx)}
                        </a>
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleRemove(url)}
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            ))}
        </div>
      )}
    </div>
  );
}
