/**
 * Aba de Copy do Disparo - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useCallback, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import { ArrowRight, Upload } from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";

interface CopyTabProps {
  campaignData: unknown;
  updateCampaignData: (updates: unknown) => void;
  onNext: () => void;
}

export const CopyTab: React.FC<CopyTabProps> = ({ 
  campaignData, 
  updateCampaignData, 
  onNext 
}) => {
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();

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
      const url = URL.createObjectURL(file);
      
      const updateKey = type === 'image' ? 'image_url' : 'video_url';
      updateCampaignData({ [updateKey]: url });

      toast({
        title: "Upload realizado!",
        description: `${type === 'image' ? 'Imagem' : 'Vídeo'} carregado com sucesso.`,
      });
    } catch (error) {
      toast({
        title: "Erro no upload",
        description: "Falha ao carregar arquivo. Tente novamente.",
        variant: "destructive",
      });
    }
  }, [updateCampaignData, toast]);

  return (
    <div className="space-y-6">
      <Card className="bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <CardTitle className="text-[--color-foreground]">Criar Copy da Campanha</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="campaign-name" className="text-[--color-foreground]">Nome da Campanha</Label>
            <Input
              id="campaign-name"
              placeholder="Ex: Campanha Black Friday 2024"
              value={campaignData.name || ''}
              onChange={(e) => updateCampaignData({ name: e.target.value })}
              className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message" className="text-[--color-foreground]">Mensagem</Label>
            <Textarea
              id="message"
              placeholder="Digite a mensagem que será enviada..."
              value={campaignData.message || ''}
              onChange={(e) => updateCampaignData({ message: e.target.value })}
              className="min-h-[200px] bg-[--color-background] border-[--color-border] text-[--color-foreground]"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-[--color-foreground]">Imagem (Opcional)</Label>
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive 
                  ? 'border-[--color-primary] bg-[--color-primary]/10' 
                  : 'border-[--color-border] bg-[--color-muted]/20'
              }`}
            >
              <Upload className="h-12 w-12 mx-auto mb-4 text-[--color-muted-foreground]" />
              <p className="text-sm text-[--color-muted-foreground] mb-2">
                Arraste uma imagem aqui ou clique para selecionar
              </p>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file, 'image');
                }}
                className="hidden"
                id="image-upload"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('image-upload')?.click()}
                className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
              >
                Selecionar Imagem
              </Button>
            </div>
            {campaignData.image_url && (
              <div className="mt-2">
                <img 
                  src={campaignData.image_url} 
                  alt="Preview" 
                  className="max-w-full h-48 object-contain rounded-lg border border-[--color-border]"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button 
              onClick={onNext}
              disabled={!campaignData.name || !campaignData.message}
              className="bg-[--color-primary] text-white"
            >
              Próximo: Criativo
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

