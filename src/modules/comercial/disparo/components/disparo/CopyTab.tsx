
import React, { useState, useCallback, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import { Upload, X, ArrowRight } from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { logWithTimestamp } from '../../utils/objectUtils';

interface CopyTabProps {
  campaignData: any;
  updateCampaignData: (updates: any) => void;
  onNext: () => void;
}

export const CopyTab: React.FC<CopyTabProps> = React.memo(({ 
  campaignData, 
  updateCampaignData, 
  onNext 
}) => {
  logWithTimestamp('CopyTab', 'Componente renderizado');
  
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();
  const renderCountRef = useRef(0);
  
  renderCountRef.current += 1;
  logWithTimestamp('CopyTab', `Render #${renderCountRef.current}`);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0], 'image');
    }
  }, []);

  const handleFileUpload = useCallback(async (file: File, type: 'image' | 'video') => {
    logWithTimestamp('CopyTab', `Upload de arquivo iniciado`, { fileName: file.name, type });
    
    if (type === 'image' && !file.type.startsWith('image/')) {
      toast({
        title: "Arquivo inválido",
        description: "Por favor, selecione apenas arquivos de imagem.",
        variant: "destructive",
      });
      return;
    }

    if (type === 'video' && !file.type.startsWith('video/')) {
      toast({
        title: "Arquivo inválido",
        description: "Por favor, selecione apenas arquivos de vídeo.",
        variant: "destructive",
      });
      return;
    }

    try {
      // TODO: Implementar upload real para Supabase Storage
      // Por enquanto, usando URL local para preview
      const url = URL.createObjectURL(file);
      
      const updateKey = type === 'image' ? 'image_url' : 'video_url';
      updateCampaignData({ [updateKey]: url });

      logWithTimestamp('CopyTab', `Upload de ${type} realizado com sucesso`);
      toast({
        title: "Upload realizado!",
        description: `${type === 'image' ? 'Imagem' : 'Vídeo'} carregado com sucesso.`,
      });
    } catch (error) {
      logWithTimestamp('CopyTab', `Erro no upload de ${type}`, error);
      toast({
        title: "Erro no upload",
        description: "Falha ao carregar arquivo. Tente novamente.",
        variant: "destructive",
      });
    }
  }, [updateCampaignData, toast]);

  // Memoized JSON config generation with stable dependencies
  const jsonConfig = useMemo(() => {
    const config = {
      message: campaignData.message || '',
      image_url: campaignData.image_url || null,
      video_url: campaignData.video_url || null,
      created_at: new Date().toISOString(),
      type: 'mass_campaign'
    };
    
    logWithTimestamp('CopyTab', 'JSON config gerado');
    return config;
  }, [campaignData.message, campaignData.image_url, campaignData.video_url]);

  const handleNext = useCallback(() => {
    logWithTimestamp('CopyTab', 'Validando dados antes de avançar');
    
    if (!campaignData.name?.trim()) {
      toast({
        title: "Nome obrigatório",
        description: "Por favor, informe o nome da campanha.",
        variant: "destructive",
      });
      return;
    }

    if (!campaignData.message?.trim()) {
      toast({
        title: "Mensagem obrigatória",
        description: "Por favor, digite a mensagem principal.",
        variant: "destructive",
      });
      return;
    }

    // Update JSON config and proceed
    updateCampaignData({ json_config: jsonConfig });
    logWithTimestamp('CopyTab', 'Avançando para próxima aba');
    onNext();
  }, [campaignData.name, campaignData.message, jsonConfig, updateCampaignData, onNext, toast]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Formulário */}
      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="campaign-name">Nome da Campanha *</Label>
          <Input
            id="campaign-name"
            placeholder="Ex: Promoção Black Friday 2024"
            value={campaignData.name || ''}
            onChange={(e) => updateCampaignData({ name: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="message">Mensagem Principal *</Label>
          <Textarea
            id="message"
            placeholder="Digite sua mensagem aqui..."
            rows={6}
            value={campaignData.message || ''}
            onChange={(e) => updateCampaignData({ message: e.target.value })}
          />
        </div>

        {/* Upload de Imagem */}
        <div className="space-y-2">
          <Label>Imagem (Opcional)</Label>
          <div
            className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
              dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            {campaignData.image_url ? (
              <div className="relative">
                <img 
                  src={campaignData.image_url} 
                  alt="Visualização da imagem anexada à campanha de disparos" 
                  className="max-h-32 mx-auto rounded"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute -top-2 -right-2"
                  onClick={() => updateCampaignData({ image_url: '' })}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <>
                <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mb-2">
                  Arraste uma imagem aqui ou clique para selecionar
                </p>
                <Input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  id="image-upload"
                  onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'image')}
                />
                <Button
                  variant="outline"
                  onClick={() => document.getElementById('image-upload')?.click()}
                >
                  Selecionar Imagem
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Upload de Vídeo */}
        <div className="space-y-2">
          <Label>Vídeo (Opcional)</Label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            {campaignData.video_url ? (
              <div className="relative">
                <video 
                  src={campaignData.video_url} 
                  className="max-h-32 mx-auto rounded"
                  controls
                />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute -top-2 -right-2"
                  onClick={() => updateCampaignData({ video_url: '' })}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <>
                <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mb-2">Selecionar vídeo</p>
                <Input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  id="video-upload"
                  onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'video')}
                />
                <Button
                  variant="outline"
                  onClick={() => document.getElementById('video-upload')?.click()}
                >
                  Selecionar Vídeo
                </Button>
              </>
            )}
          </div>
        </div>

        <Button onClick={handleNext} className="w-full">
          Próximo: Visualizar Criativo
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>

      {/* Preview JSON */}
      <div>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Preview JSON</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted/30 dark:bg-muted/20 p-4 rounded text-xs overflow-auto max-h-96">
              {JSON.stringify(jsonConfig, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
});

CopyTab.displayName = 'CopyTab';
