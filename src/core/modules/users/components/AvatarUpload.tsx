// @ts-nocheck
import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Camera, Loader2, Upload, X } from 'lucide-react';
import { useUploadAvatar } from '../hooks/useUserProfileManagement';
import { toast } from 'sonner';

interface AvatarUploadProps {
  userId: string;
  currentUrl?: string;
  currentName?: string;
  onUploadComplete?: (url: string) => void;
}

export const AvatarUpload: React.FC<AvatarUploadProps> = ({
  userId,
  currentUrl,
  currentName = 'U',
  onUploadComplete
}) => {
  const [preview, setPreview] = useState<string | null>(null);
  const uploadMutation = useUploadAvatar();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validação
    if (!file.type.startsWith('image/')) {
      toast.error('Apenas imagens são permitidas');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Imagem muito grande (máx 2MB)');
      return;
    }

    // Preview
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);

    // Upload
    try {
      const url = await uploadMutation.mutateAsync({ userId, file });
      onUploadComplete?.(url);
      toast.success('Avatar atualizado!');
    } catch (error) {
      toast.error('Erro ao fazer upload');
      setPreview(null);
    }
  };

  const displayUrl = preview || currentUrl;

  return (
    <div className="flex items-center gap-6">
      <div className="relative group">
        <div className="h-28 w-28 rounded-2xl overflow-hidden border-4 border-white shadow-xl bg-gradient-to-br from-blue-500 to-purple-600">
          {displayUrl ? (
            <img 
              src={displayUrl} 
              alt="Avatar" 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white text-4xl font-bold">
              {currentName[0]?.toUpperCase() || 'U'}
            </div>
          )}
        </div>
        
        {uploadMutation.isPending && (
          <div className="absolute inset-0 bg-black/60 rounded-2xl flex items-center justify-center">
            <Loader2 className="h-10 w-10 text-white animate-spin" />
          </div>
        )}

        {/* Overlay no hover */}
        <label htmlFor="avatar-upload" className="absolute inset-0 bg-black/0 hover:bg-black/40 rounded-2xl flex items-center justify-center cursor-pointer transition-all opacity-0 group-hover:opacity-100">
          <div className="text-center text-white">
            <Camera className="h-8 w-8 mx-auto mb-1" />
            <span className="text-xs font-medium">Alterar</span>
          </div>
        </label>
      </div>

      <div className="space-y-3">
        <div>
          <h4 className="font-semibold text-sm mb-1">Foto de Perfil</h4>
          <p className="text-xs text-muted-foreground">
            JPG, PNG ou WebP. Máximo 2MB.
          </p>
        </div>

        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => document.getElementById('avatar-upload')?.click()}
            disabled={uploadMutation.isPending}
          >
            <Upload className="h-4 w-4 mr-2" />
            Escolher Foto
          </Button>
          
          {displayUrl && !uploadMutation.isPending && (
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => {
                setPreview(null);
                onUploadComplete?.('');
              }}
            >
              <X className="h-4 w-4 mr-2" />
              Remover
            </Button>
          )}
        </div>

        <input
          id="avatar-upload"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelect}
          disabled={uploadMutation.isPending}
        />
      </div>
    </div>
  );
};
