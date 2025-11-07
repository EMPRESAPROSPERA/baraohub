
import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Textarea } from "@/core/ui/library/textarea";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { ArrowLeft, ArrowRight, Upload, X, Image, Video, Loader2 } from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { useFileUpload } from '../../hooks/useFileUpload';

interface CreativeTabProps {
  campaignData: any;
  updateCampaignData: (updates: any) => void;
  onNext: () => void;
  onBack: () => void;
}

export const CreativeTab: React.FC<CreativeTabProps> = ({
  campaignData,
  updateCampaignData,
  onNext,
  onBack
}) => {
  console.log('CreativeTab: Componente renderizado');
  
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const { uploadFile, deleteFile, isUploading } = useFileUpload();

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('CreativeTab: Iniciando upload de', type, ':', file.name);
    
    // Validar tipo de arquivo
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    
    if (type === 'image' && !isImage) {
      toast({
        title: "Tipo de arquivo inválido",
        description: "Por favor, selecione uma imagem válida.",
        variant: "destructive",
      });
      return;
    }
    
    if (type === 'video' && !isVideo) {
      toast({
        title: "Tipo de arquivo inválido", 
        description: "Por favor, selecione um vídeo válido.",
        variant: "destructive",
      });
      return;
    }

    // Validar tamanho (10MB para imagem, 50MB para vídeo)
    const maxSize = type === 'image' ? 10 * 1024 * 1024 : 50 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: "Arquivo muito grande",
        description: `O arquivo deve ter no máximo ${type === 'image' ? '10MB' : '50MB'}.`,
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Remover arquivo anterior se existir
      const currentUrl = type === 'image' ? campaignData.image_url : campaignData.video_url;
      if (currentUrl) {
        const pathMatch = currentUrl.match(/\/mass-dispatch-media\/(.+)$/);
        if (pathMatch) {
          await deleteFile(pathMatch[1]);
        }
      }

      // Fazer upload do novo arquivo
      const publicUrl = await uploadFile(file, type === 'image' ? 'images' : 'videos');
      
      if (publicUrl) {
        const updateKey = type === 'image' ? 'image_url' : 'video_url';
        updateCampaignData({ [updateKey]: publicUrl });
        
        console.log('CreativeTab: Upload concluído. URL:', publicUrl);
        toast({
          title: `${type === 'image' ? 'Imagem' : 'Vídeo'} carregado!`,
          description: "Arquivo enviado com sucesso.",
        });
      }
    } catch (error: any) {
      console.error('CreativeTab: Erro no upload:', error);
      toast({
        title: "Erro no upload",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
      // Limpar input
      event.target.value = '';
    }
  }, [campaignData, updateCampaignData, uploadFile, deleteFile, toast]);

  const handleRemoveFile = useCallback(async (type: 'image' | 'video') => {
    console.log('CreativeTab: Removendo', type);
    
    const currentUrl = type === 'image' ? campaignData.image_url : campaignData.video_url;
    if (!currentUrl) return;

    setIsProcessing(true);

    try {
      // Extrair path do arquivo da URL
      const pathMatch = currentUrl.match(/\/mass-dispatch-media\/(.+)$/);
      if (pathMatch) {
        await deleteFile(pathMatch[1]);
      }

      const updateKey = type === 'image' ? 'image_url' : 'video_url';
      updateCampaignData({ [updateKey]: null });
      
      toast({
        title: `${type === 'image' ? 'Imagem' : 'Vídeo'} removido`,
        description: "Arquivo removido com sucesso.",
      });
    } catch (error: any) {
      console.error('CreativeTab: Erro ao remover arquivo:', error);
      toast({
        title: "Erro ao remover arquivo",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [campaignData, updateCampaignData, deleteFile, toast]);

  const handleNext = useCallback(() => {
    console.log('CreativeTab: Validando dados para próxima etapa');
    
    if (!campaignData.message?.trim()) {
      toast({
        title: "Mensagem obrigatória",
        description: "Por favor, escreva a mensagem da campanha.",
        variant: "destructive",
      });
      return;
    }

    console.log('CreativeTab: Dados válidos, avançando para próxima etapa');
    onNext();
  }, [campaignData.message, onNext, toast]);

  console.log('CreativeTab: Renderizando interface');

  return (
    <div className="space-y-6">
      {/* Mensagem */}
      <Card>
        <CardHeader>
          <CardTitle>?? Mensagem da Campanha</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="message">Mensagem *</Label>
            <Textarea
              id="message"
              placeholder="Digite aqui a mensagem que será enviada para os leads..."
              value={campaignData.message || ''}
              onChange={(e) => updateCampaignData({ message: e.target.value })}
              className="min-h-[120px]"
              disabled={isProcessing || isUploading}
            />
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/70">
              Dica: Use uma linguagem clara e objetiva. A mensagem será enviada via WhatsApp ou email.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Upload de Mídia */}
      <Card>
        <CardHeader>
          <CardTitle>?? Mídia da Campanha</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Upload de Imagem */}
          <div className="space-y-4">
            <h4 className="font-medium flex items-center gap-2">
              <Image className="h-4 w-4" />
              Imagem (Opcional)
            </h4>
            
            {campaignData.image_url ? (
              <div className="relative border rounded-lg p-4 bg-muted/30 dark:bg-muted/20">
                <img 
                  src={campaignData.image_url} 
                  alt="Visualização da imagem da campanha de marketing - conteúdo criativo selecionado"
                  className="max-w-full max-h-48 rounded-lg mx-auto"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => handleRemoveFile('image')}
                  disabled={isProcessing || isUploading}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mb-4">
                  Adicione uma imagem para acompanhar sua mensagem
                </p>
                <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mb-4">
                  Formatos: JPG, PNG, GIF • Tamanho máximo: 10MB
                </p>
                
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  id="image-upload"
                  onChange={(e) => handleFileUpload(e, 'image')}
                  disabled={isProcessing || isUploading}
                />
                
                <Button
                  variant="outline"
                  onClick={() => document.getElementById('image-upload')?.click()}
                  disabled={isProcessing || isUploading}
                >
                  {isUploading || isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    'Selecionar Imagem'
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* Upload de Vídeo */}
          <div className="space-y-4">
            <h4 className="font-medium flex items-center gap-2">
              <Video className="h-4 w-4" />
              Vídeo (Opcional)
            </h4>
            
            {campaignData.video_url ? (
              <div className="relative border rounded-lg p-4 bg-muted/30 dark:bg-muted/20">
                <video 
                  src={campaignData.video_url}
                  controls
                  className="max-w-full max-h-48 rounded-lg mx-auto"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => handleRemoveFile('video')}
                  disabled={isProcessing || isUploading}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mb-4">
                  Adicione um vídeo para sua campanha
                </p>
                <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mb-4">
                  Formatos: MP4, MOV, AVI • Tamanho máximo: 50MB
                </p>
                
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  id="video-upload"
                  onChange={(e) => handleFileUpload(e, 'video')}
                  disabled={isProcessing || isUploading}
                />
                
                <Button
                  variant="outline"
                  onClick={() => document.getElementById('video-upload')?.click()}
                  disabled={isProcessing || isUploading}
                >
                  {isUploading || isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    'Selecionar Vídeo'
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* Aviso sobre mídia */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>?? Dica:</strong> Imagens e vídeos podem aumentar significativamente o engajamento de suas campanhas. 
              Certifique-se de que o conteúdo seja relevante para sua mensagem.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Preview da Campanha */}
      <Card>
        <CardHeader>
          <CardTitle>?? Preview da Campanha</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-muted/30 dark:bg-muted/20 p-4 rounded-lg space-y-4">
            <div className="bg-background dark:bg-background p-3 rounded-lg shadow-sm">
              <p className="text-sm whitespace-pre-wrap">
                {campaignData.message || 'Sua mensagem aparecerá aqui...'}
              </p>
              
              {campaignData.image_url && (
                <img 
                  src={campaignData.image_url} 
                  alt="Preview"
                  className="mt-3 max-w-full max-h-32 rounded-lg"
                />
              )}
              
              {campaignData.video_url && (
                <video 
                  src={campaignData.video_url}
                  controls={false}
                  className="mt-3 max-w-full max-h-32 rounded-lg"
                />
              )}
            </div>
            
            <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 text-center">
              Preview de como a mensagem aparecerá no WhatsApp
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Navegação */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack} disabled={isProcessing || isUploading}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar: Copy
        </Button>
        
        <Button 
          onClick={handleNext}
          className="bg-blue-600 hover:bg-blue-700"
          disabled={isProcessing || isUploading}
        >
          {isProcessing || isUploading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <>
              Próximo: Enviar
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
