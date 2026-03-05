import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Download, Edit, FileText, History, ImagePlus, Loader2, Package, Pencil, RefreshCw, RotateCcw, Star, Upload, Wand2, X } from "lucide-react";
import JSZip from 'jszip';
import { Badge } from "@/core/ui/library/badge";
import { supabase } from "@/integrations/supabase/client";
import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/core/ui/hooks/useToast";
import { CreativeEditor } from "./CreativeEditor";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Label } from "@/core/ui/library/label";
import { useMarketing } from "@/modules/comercial/marketing/nicho/madereira/context/MarketingContext";
import { CalendarPlus } from 'lucide-react';
import { useAIAvailability } from "@/core/hooks/useAIAvailability";

const AICreatives = () => {
  const { toast } = useToast();
  const { selectedCopy, setSelectedCopy, setSelectedCreative, navigateToCalendar } = useMarketing();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCreatives, setGeneratedCreatives] = useState<unknown[]>([]);
  const [modificationRequests, setModificationRequests] = useState<{[key: string]: string}>({});
  const [editingCreative, setEditingCreative] = useState<unknown>(null);
  const [aiEditingCreative, setAiEditingCreative] = useState<unknown>(null);
  const [aiEditInstructions, setAiEditInstructions] = useState("");
  const [formData, setFormData] = useState({
    creativeType: 'image',
    format: 'feed',
    description: '',
    headline: '',
    style: 'Moderno'
  });
  const [uploadedImages, setUploadedImages] = useState<File[]>([]);
  const [uploadedImageUrls, setUploadedImageUrls] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [creativeVersions, setCreativeVersions] = useState<Map<string, Array<{
    id: string;
    image_url: string;
    headline?: string;
    timestamp: Date;
    correction_instructions?: string;
  }>>>(new Map());
  const [viewingHistoryCreative, setViewingHistoryCreative] = useState<unknown>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'zip' | 'pdf' | null>(null);

  const ai = useAIAvailability('marketing-creatives');

  // Preencher descrição automaticamente quando uma copy for selecionada
  useEffect(() => {
    if (selectedCopy) {
      setFormData(prev => ({
        ...prev,
        description: selectedCopy
      }));
      // Limpar a copy selecionada para evitar preenchimento automático em futuras visitas
      setSelectedCopy('');
    }
  }, [selectedCopy, setSelectedCopy]);

  // Preencher instruções de correção quando abrir modal "Corrigir com IA"
  useEffect(() => {
    if (aiEditingCreative) {
      const pendingModification = modificationRequests[aiEditingCreative.id];
      if (pendingModification) {
        setAiEditInstructions(pendingModification);
      }
    }
  }, [aiEditingCreative, modificationRequests]);

  const MAX_IMAGES = 5;

  const handleImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const totalImages = uploadedImages.length + files.length;
    if (totalImages > MAX_IMAGES) {
      toast({
        title: "Limite excedido",
        description: `Você pode adicionar no máximo ${MAX_IMAGES} imagens`,
        variant: "destructive"
      });
      return;
    }

    const invalidFiles = files.filter(file => !file.type.startsWith('image/'));
    if (invalidFiles.length > 0) {
      toast({
        title: "Formato inválido",
        description: "Por favor, selecione apenas imagens",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    try {
      const uploadPromises = files.map(async (file) => {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('marketing-creatives')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('marketing-creatives')
          .getPublicUrl(filePath);

        return { file, publicUrl };
      });

      const results = await Promise.all(uploadPromises);

      setUploadedImages(prev => [...prev, ...results.map(r => r.file)]);
      setUploadedImageUrls(prev => [...prev, ...results.map(r => r.publicUrl)]);
      
      toast({
        title: `${files.length} ${files.length === 1 ? 'imagem carregada' : 'imagens carregadas'}!`,
        description: "Suas imagens serão usadas como base para o criativo",
      });
    } catch (error: unknown) {
      console.error('Erro ao fazer upload:', error);
      toast({
        title: "Erro no upload",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
      // Resetar o input para permitir selecionar os mesmos arquivos novamente
      e.target.value = '';
    }
  }, [uploadedImages.length, toast]);

  const handleRemoveImage = useCallback((index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
    setUploadedImageUrls(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!formData.description.trim()) {
      toast({
        title: "Campo obrigatório",
        description: "Digite uma descrição para o criativo",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('creative-generator', {
        body: {
          creative_type: formData.creativeType,
          format: formData.format,
          description: formData.description,
          headline: formData.headline,
          style: formData.style,
          base_image_urls: uploadedImageUrls
        }
      });

      if (error) {
        // Extrair mensagem de erro amigável do backend
        const errorMessage = data?.error || error.message || "Não foi possível gerar o criativo neste momento";
        throw new Error(errorMessage);
      }

      if (!data || !data.creative) {
        console.error('Resposta inválida da API:', data);
        throw new Error('O servidor retornou uma resposta inválida. Tente novamente.');
      }

      // Se a IA retornou uma headline, preencher o campo automaticamente
      const generatedHeadline = data.creative.generated_headline;
      if (generatedHeadline) {
        setFormData(prev => ({
          ...prev,
          headline: generatedHeadline
        }));
      }

      setGeneratedCreatives(prev => [...prev, data.creative]);
      
      toast({
        title: "Criativo gerado!",
        description: "Seu criativo está pronto para download",
      });
    } catch (error: unknown) {
      console.error('Erro ao gerar criativo:', error);
      
      // Mensagem amigável para o usuário
      const userMessage = error.message?.includes('Failed to send')
        ? 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'
        : error.message || 'Não foi possível gerar o criativo agora. Tente novamente em alguns minutos.';
      
      toast({
        title: "Erro ao gerar criativo",
        description: userMessage,
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  }, [formData, uploadedImageUrls, toast]);

  const handleDownload = useCallback(async (imageUrl: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `criativo-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Download iniciado",
        description: "Seu criativo está sendo baixado",
      });
    } catch (error) {
      console.error('Erro ao baixar criativo:', error);
      toast({
        title: "Erro ao baixar",
        description: "Não foi possível baixar o criativo. Tente novamente.",
        variant: "destructive"
      });
    }
  }, [toast]);

  const handleModification = useCallback(async (creativeId: string) => {
    const modRequest = modificationRequests[creativeId];
    if (!modRequest?.trim()) {
      toast({
        title: "Campo obrigatório",
        description: "Digite a modificação desejada",
        variant: "destructive"
      });
      return;
    }

    const creative = generatedCreatives.find(c => c.id === creativeId);
    if (!creative) return;

    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('creative-generator', {
        body: {
          creative_type: creative.creative_type,
          format: creative.format,
          description: creative.description,
          headline: creative.headline,
          style: creative.style,
          base_image_url: creative.image_url,
          correction_instructions: modRequest
        }
      });

      if (error) throw error;

      setGeneratedCreatives(prev => [...prev, data.creative]);
      setModificationRequests(prev => ({ ...prev, [creativeId]: '' }));
      
      toast({
        title: "Criativo modificado!",
        description: "Seu criativo foi gerado com as alterações solicitadas",
      });
    } catch (error: unknown) {
      console.error('Erro ao modificar criativo:', error);
      toast({
        title: "Erro ao modificar criativo",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  }, [modificationRequests, generatedCreatives, toast]);

  const handleAiEditRequest = useCallback(async () => {
    if (!aiEditInstructions.trim()) {
      toast({
        title: "Campo obrigatório",
        description: "Digite as instruções para correção",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    try {
      // Salvar versão anterior no histórico antes de aplicar correções
      setCreativeVersions(prev => {
        const newVersions = new Map(prev);
        const creativeHistory = newVersions.get(aiEditingCreative.id) || [];
        
        // Adicionar versão atual ao histórico
        creativeHistory.push({
          id: `${aiEditingCreative.id}_v${creativeHistory.length}`,
          image_url: aiEditingCreative.image_url,
          headline: aiEditingCreative.headline,
          timestamp: new Date(),
          correction_instructions: aiEditInstructions
        });
        
        // Limitar a 10 versões
        if (creativeHistory.length > 10) {
          creativeHistory.shift();
        }
        
        newVersions.set(aiEditingCreative.id, creativeHistory);
        return newVersions;
      });

      const { data, error } = await supabase.functions.invoke('creative-generator', {
        body: {
          creative_type: aiEditingCreative.creative_type,
          format: aiEditingCreative.format,
          description: `${aiEditingCreative.description}`,
          headline: aiEditingCreative.headline,
          style: aiEditingCreative.style,
          base_image_url: aiEditingCreative.image_url,
          correction_instructions: aiEditInstructions
        }
      });

      if (error) {
        if (error.message?.includes('429')) {
          throw new Error('Limite de requisições atingido. Aguarde alguns instantes e tente novamente.');
        }
        if (error.message?.includes('402')) {
          throw new Error('Créditos insuficientes. Adicione créditos em Settings → Workspace → Usage.');
        }
        throw error;
      }

      // Atualizar criativo com nova imagem e headline (se foi alterada)
      setGeneratedCreatives(prev => 
        prev.map(c => c.id === aiEditingCreative.id ? { 
          ...c, 
          image_url: data.creative.image_url || c.image_url,
          headline: data.creative.headline || c.headline,
          carousel_images: data.creative.carousel_images || c.carousel_images,
          video_url: data.creative.video_url || c.video_url
        } : c)
      );
      
      setAiEditingCreative(null);
      setAiEditInstructions("");
      
      toast({
        title: "✅ Criativo atualizado!",
        description: "Nova versão aplicada com sucesso. Preview atualizado.",
      });
    } catch (error: unknown) {
      console.error('Erro ao corrigir criativo:', error);
      toast({
        title: "Erro ao corrigir criativo",
        description: error.message || "Ocorreu um erro desconhecido",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  }, [aiEditingCreative, aiEditInstructions, toast]);

  const handleSaveEditedCreative = useCallback((updatedImageUrl: string) => {
    setGeneratedCreatives(prev => 
      prev.map(c => c.id === editingCreative?.id ? { ...c, image_url: updatedImageUrl } : c)
    );
    setEditingCreative(null);
  }, [editingCreative]);

  const toggleFavorite = useCallback((creativeId: string) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(creativeId)) {
        newFavorites.delete(creativeId);
        toast({
          title: "Removido dos favoritos",
          description: "Criativo removido da biblioteca",
        });
      } else {
        newFavorites.add(creativeId);
        toast({
          title: "⭐ Adicionado aos favoritos!",
          description: "Criativo salvo na biblioteca para reutilização",
        });
      }
      return newFavorites;
    });
  }, [toast]);

  const handleRestoreVersion = useCallback((creativeId: string, versionIndex: number) => {
    const versions = creativeVersions.get(creativeId);
    if (!versions || !versions[versionIndex]) return;

    const versionToRestore = versions[versionIndex];
    const currentCreative = generatedCreatives.find(c => c.id === creativeId);
    
    if (!currentCreative) return;

    // Salvar versão atual antes de restaurar
    setCreativeVersions(prev => {
      const newVersions = new Map(prev);
      const creativeHistory = [...(newVersions.get(creativeId) || [])];
      
      creativeHistory.push({
        id: `${creativeId}_v${creativeHistory.length}`,
        image_url: currentCreative.image_url,
        headline: currentCreative.headline,
        timestamp: new Date(),
        correction_instructions: 'Versão antes de restaurar'
      });
      
      if (creativeHistory.length > 10) {
        creativeHistory.shift();
      }
      
      newVersions.set(creativeId, creativeHistory);
      return newVersions;
    });

    // Restaurar versão selecionada
    setGeneratedCreatives(prev =>
      prev.map(c => c.id === creativeId ? {
        ...c,
        image_url: versionToRestore.image_url,
        headline: versionToRestore.headline
      } : c)
    );

    setViewingHistoryCreative(null);
    
    toast({
      title: "🔄 Versão restaurada!",
      description: "Criativo voltou para a versão selecionada.",
    });
  }, [creativeVersions, generatedCreatives, toast]);

  const handleSchedulePost = useCallback((creative: unknown) => {
    const caption = creative.description || '';
    const hashtags = ''; // Adicionar hashtags se existirem no criativo
    const fullContent = `${caption}${hashtags ? '\n\n' + hashtags : ''}`;
    
    setSelectedCreative({
      imageUrl: creative.image_url,
      caption: creative.description || '',
      hashtags: hashtags
    });
    
    navigateToCalendar();
    
    toast({
      title: "Criativo selecionado",
      description: "Abrindo calendário para agendamento...",
    });
  }, [setSelectedCreative, navigateToCalendar, toast]);

  const handleExportFavorites = useCallback(async (format: 'zip' | 'pdf') => {
    const favoriteCreatives = generatedCreatives.filter(c => favorites.has(c.id));
    
    if (favoriteCreatives.length === 0) {
      toast({
        title: "Nenhum favorito",
        description: "Adicione criativos aos favoritos antes de exportar",
        variant: "destructive"
      });
      return;
    }

    setIsExporting(true);
    
    try {
      if (format === 'zip') {
        const zip = new JSZip();
        
        for (let i = 0; i < favoriteCreatives.length; i++) {
          const creative = favoriteCreatives[i];
          const response = await fetch(creative.image_url);
          const blob = await response.blob();
          const fileName = `criativo_${i + 1}_${creative.headline?.replace(/[^a-z0-9]/gi, '_').substring(0, 30) || 'sem_titulo'}.png`;
          zip.file(fileName, blob);
          
          // Adicionar metadados
          const metadata = `Headline: ${creative.headline || 'N/A'}\nDescrição: ${creative.description || 'N/A'}\nData: ${new Date(creative.created_at).toLocaleDateString()}\n`;
          zip.file(`${fileName.replace('.png', '')}_info.txt`, metadata);
        }
        
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `criativos_favoritos_${new Date().toISOString().split('T')[0]}.zip`;
        link.click();
        URL.revokeObjectURL(url);
        
        toast({
          title: "✅ ZIP exportado!",
          description: `${favoriteCreatives.length} criativos exportados com sucesso`,
        });
      } else {
        const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage();
        const { width: pageWidth, height: pageHeight } = page.getSize();
        const margin = 10 * 2.83465; // ~10mm in points

        // Embed font
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

        let currentPage = page;
        let yPos = pageHeight - margin;

        for (let i = 0; i < favoriteCreatives.length; i++) {
          if (i > 0) {
            currentPage = pdfDoc.addPage();
            yPos = pageHeight - margin;
          }

          const creative = favoriteCreatives[i];

          // Adicionar título
          currentPage.drawText(`Criativo ${i + 1}`, {
            x: margin,
            y: yPos - 16,
            size: 16,
            font: fontBold,
            color: rgb(0, 0, 0)
          });
          yPos -= 30;

          // Adicionar metadados
          const drawMeta = (label: string, value: string, y: number) => {
             currentPage.drawText(`${label}: ${value}`, {
                x: margin,
                y,
                size: 10,
                font,
                color: rgb(0, 0, 0)
             });
          };

          drawMeta('Headline', creative.headline || 'N/A', yPos);
          yPos -= 14;
          drawMeta('Descrição', creative.description || 'N/A', yPos);
          yPos -= 14;
          drawMeta('Data', new Date(creative.created_at).toLocaleDateString(), yPos);
          yPos -= 20;

          // Adicionar imagem
          try {
            const response = await fetch(creative.image_url);
            const blob = await response.blob();
            const arrayBuffer = await blob.arrayBuffer();
            
            let image;
            if (creative.image_url.toLowerCase().endsWith('.png')) {
                 image = await pdfDoc.embedPng(arrayBuffer);
            } else {
                 image = await pdfDoc.embedJpg(arrayBuffer);
            }

            const imgWidth = pageWidth - (margin * 2);
            const imgHeight = (imgWidth * 3) / 4; 
            const scaledDims = image.scaleToFit(imgWidth, imgHeight);

            currentPage.drawImage(image, {
              x: margin,
              y: yPos - scaledDims.height,
              width: scaledDims.width,
              height: scaledDims.height
            });
          } catch (error) {
            console.error('Erro ao adicionar imagem ao PDF:', error);
          }
        }

        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `criativos_favoritos_${new Date().toISOString().split('T')[0]}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        toast({
          title: "✅ PDF exportado!",
          description: `${favoriteCreatives.length} criativos exportados com sucesso`,
        });
      }
    } catch (error: unknown) {
      console.error('Erro ao exportar:', error);
      toast({
        title: "Erro ao exportar",
        description: error.message || "Ocorreu um erro ao exportar os criativos",
        variant: "destructive"
      });
    } finally {
      setIsExporting(false);
      setExportFormat(null);
    }
  }, [generatedCreatives, favorites, toast]);

  const filteredCreatives = showFavoritesOnly 
    ? generatedCreatives.filter(c => favorites.has(c.id))
    : generatedCreatives;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImagePlus className="h-5 w-5" />
            Gerador de Criativos com IA
          </CardTitle>
          <CardDescription>
            Crie imagens e vídeos otimizados para suas campanhas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tipo de Criativo</label>
              <Select value={formData.creativeType} onValueChange={(value) => setFormData({...formData, creativeType: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="image">Imagem</SelectItem>
                  <SelectItem value="video">Vídeo</SelectItem>
                  <SelectItem value="carousel">Carrossel</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Formato</label>
              <Select value={formData.format} onValueChange={(value) => setFormData({...formData, format: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o formato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="feed">Feed (1:1)</SelectItem>
                  <SelectItem value="stories">Stories (9:16)</SelectItem>
                  <SelectItem value="reels">Reels (9:16)</SelectItem>
                  <SelectItem value="landscape">Paisagem (16:9)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="base-images" className="text-sm font-medium">
              Imagens Base (Opcional - máximo {MAX_IMAGES})
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="base-images"
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                disabled={isUploading || uploadedImages.length >= MAX_IMAGES}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('base-images')?.click()}
                disabled={isUploading || uploadedImages.length >= MAX_IMAGES}
                className="w-full"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    {uploadedImages.length === 0 
                      ? 'Adicionar imagens dos móveis'
                      : `Adicionar mais imagens (${uploadedImages.length}/${MAX_IMAGES})`
                    }
                  </>
                )}
              </Button>
            </div>
            {uploadedImages.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                {uploadedImages.map((_, index) => (
                  <div key={index} className="relative">
                    <div className="aspect-square bg-muted rounded-lg overflow-hidden">
                      <img
                        src={uploadedImageUrls[index]}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute top-1 right-1 h-6 w-6"
                      onClick={() => handleRemoveImage(index)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Descrição do Criativo</label>
            <Input 
              placeholder="Ex: Adicionar texto promocional, mudar fundo para ambiente externo..." 
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Headline do Criativo</label>
            <Input 
              placeholder="Ex: Até 50% OFF na Black Friday" 
              value={formData.headline}
              onChange={(e) => setFormData({...formData, headline: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Estilo Visual</label>
            <div className="flex flex-wrap gap-2">
              {['Moderno', 'Minimalista', 'Colorido', 'Profissional', 'Divertido'].map((style) => (
                <Badge 
                  key={style}
                  variant={formData.style === style ? "default" : "outline"} 
                  className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
                  onClick={() => setFormData({...formData, style})}
                >
                  {style}
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            {!ai.isLoading && !ai.isAvailable && (
              <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-lg flex items-center justify-center">
                A Inteligência Artificial não está configurada para esta função. Habilite-a nas Configurações.
              </div>
            )}
            <Button className="w-full" onClick={handleGenerate} disabled={isGenerating || ai.isLoading || !ai.isAvailable}>
              {isGenerating || ai.isLoading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4 mr-2" />
              )}
              Gerar Criativo
            </Button>
          </div>
        </CardContent>
      </Card>

      {generatedCreatives.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Preencha os campos acima e clique em "Gerar Criativo" para criar imagens com IA
          </CardContent>
        </Card>
      )}

      {generatedCreatives.length > 0 && (
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 className="text-lg font-semibold">
            {showFavoritesOnly ? `Biblioteca de Favoritos (${favorites.size})` : `Criativos Gerados (${generatedCreatives.length})`}
          </h3>
          <div className="flex gap-2">
            {favorites.size > 0 && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setExportFormat('zip')}
                  disabled={isExporting}
                >
                  {isExporting && exportFormat === 'zip' ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Package className="h-4 w-4 mr-2" />
                  )}
                  Exportar ZIP
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setExportFormat('pdf')}
                  disabled={isExporting}
                >
                  {isExporting && exportFormat === 'pdf' ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <FileText className="h-4 w-4 mr-2" />
                  )}
                  Exportar PDF
                </Button>
              </>
            )}
            <Button
              variant={showFavoritesOnly ? "default" : "outline"}
              size="sm"
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            >
              {showFavoritesOnly ? "Ver Todos" : `⭐ Ver Favoritos (${favorites.size})`}
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCreatives.map((creative, index) => (
          <Card key={creative.id}>
            <CardHeader>
              <CardTitle className="text-base">Criativo Gerado #{index + 1}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="aspect-square bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg flex items-center justify-center overflow-hidden">
                {creative.image_url ? (
                  <img 
                    src={creative.image_url} 
                    alt={creative.description}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-12 w-12 text-muted-foreground" />
                )}
              </div>
              <div className="flex gap-2">
                <Button 
                  variant={favorites.has(creative.id) ? "default" : "outline"}
                  size="sm" 
                  className="flex-1"
                  onClick={() => toggleFavorite(creative.id)}
                >
                  {favorites.has(creative.id) ? "⭐ Favorito" : "☆ Favoritar"}
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => setViewingHistoryCreative(creative)}
                  disabled={!creativeVersions.has(creative.id) || creativeVersions.get(creative.id)!.length === 0}
                >
                  <History className="h-4 w-4 mr-2" />
                  Histórico
                </Button>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => setAiEditingCreative(creative)}
                >
                  <Wand2 className="h-4 w-4 mr-2" />
                  Corrigir com IA
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => setEditingCreative(creative)}
                >
                  <Pencil className="h-4 w-4 mr-2" />
                  Editar Manual
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => handleDownload(creative.image_url)}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Baixar
                </Button>
              </div>
              <Button 
                variant="default" 
                size="sm" 
                className="w-full"
                onClick={() => handleSchedulePost(creative)}
              >
                <CalendarPlus className="h-4 w-4 mr-2" />
                Agendar Post
              </Button>

              {/* Copy Completa */}
              <div className="space-y-2 p-4 bg-muted/50 rounded-lg">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Headline</label>
                  <p className="text-sm font-semibold">{creative.headline || "Sem headline"}</p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Copy Completa</label>
                  <p className="text-sm text-muted-foreground leading-relaxed">{creative.description || "Sem descrição"}</p>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Solicitar Alterações</label>
                <div className="flex gap-2">
                  <Input 
                    placeholder="Ex: mudar cor de fundo para azul, adicionar logo..."
                    value={modificationRequests[creative.id] || ''}
                    onChange={(e) => setModificationRequests(prev => ({
                      ...prev,
                      [creative.id]: e.target.value
                    }))}
                  />
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleModification(creative.id)}
                    disabled={isGenerating}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="text-xs text-muted-foreground">
                <strong>Descrição:</strong> {creative.description}
              </div>
            </CardContent>
          </Card>
          ))}
      </div>

      {editingCreative && (
        <CreativeEditor
          isOpen={!!editingCreative}
          onClose={() => setEditingCreative(null)}
          creative={editingCreative}
          onSave={handleSaveEditedCreative}
        />
      )}

      {/* Dialog para correções com IA */}
      <Dialog open={!!aiEditingCreative} onOpenChange={() => setAiEditingCreative(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Corrigir Criativo com IA</DialogTitle>
            <DialogDescription>
              Descreva exatamente o que precisa ser corrigido ou alterado no criativo
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {aiEditingCreative?.image_url && (
              <div className="max-h-[50vh] bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg flex items-center justify-center overflow-auto">
                <img 
                  src={aiEditingCreative.image_url} 
                  alt="Criativo atual"
                  className="w-full h-auto object-contain"
                />
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Instruções de Correção</label>
              <Textarea
                placeholder="Exemplo: 'Corrigir o texto que está com erro de digitação no título', 'Mudar a cor do fundo de azul para verde', 'Adicionar o logo da empresa no canto superior direito', 'Melhorar a iluminação da foto principal'..."
                value={aiEditInstructions}
                onChange={(e) => setAiEditInstructions(e.target.value)}
                rows={6}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                💡 Dica: Seja específico sobre o que precisa mudar. A IA entenderá melhor instruções claras e objetivas.
              </p>
            </div>

            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setAiEditingCreative(null);
                  setAiEditInstructions("");
                }}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button 
                onClick={handleAiEditRequest}
                disabled={isGenerating || !aiEditInstructions.trim()}
                className="flex-1"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processando...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4 mr-2" />
                    Aplicar Correções
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog para seleção de formato de exportação */}
      <Dialog open={!!exportFormat} onOpenChange={() => setExportFormat(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Exportar Favoritos</DialogTitle>
            <DialogDescription>
              Exportar {favorites.size} {favorites.size === 1 ? 'criativo' : 'criativos'} favoritos
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Confirme o formato de exportação selecionado:
            </p>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setExportFormat(null)}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={() => exportFormat && handleExportFavorites(exportFormat)}
                disabled={isExporting}
                className="flex-1"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Exportando...
                  </>
                ) : (
                  <>
                    {exportFormat === 'zip' ? <Package className="h-4 w-4 mr-2" /> : <FileText className="h-4 w-4 mr-2" />}
                    Confirmar {exportFormat === 'zip' ? 'ZIP' : 'PDF'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog para histórico de versões */}
      <Dialog open={!!viewingHistoryCreative} onOpenChange={() => setViewingHistoryCreative(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Histórico de Versões</DialogTitle>
            <DialogDescription>
              Versões anteriores deste criativo com correções aplicadas
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {viewingHistoryCreative && creativeVersions.get(viewingHistoryCreative.id)?.map((version, index) => (
              <Card key={version.id}>
                <CardContent className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-1">
                      <img
                        src={version.image_url}
                        alt={`Versão ${index + 1}`}
                        className="w-full h-auto rounded-lg object-cover"
                      />
                    </div>
                    <div className="md:col-span-2 space-y-2">
                      <div>
                        <p className="text-sm font-semibold">Versão {index + 1}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(version.timestamp).toLocaleString('pt-BR')}
                        </p>
                      </div>
                      {version.headline && (
                        <div>
                          <p className="text-xs font-medium">Headline:</p>
                          <p className="text-sm">{version.headline}</p>
                        </div>
                      )}
                      {version.correction_instructions && (
                        <div>
                          <p className="text-xs font-medium">Correções aplicadas:</p>
                          <p className="text-sm text-muted-foreground">{version.correction_instructions}</p>
                        </div>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRestoreVersion(viewingHistoryCreative.id, index)}
                        className="mt-2"
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Restaurar esta versão
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {viewingHistoryCreative && (!creativeVersions.has(viewingHistoryCreative.id) || creativeVersions.get(viewingHistoryCreative.id)!.length === 0) && (
              <p className="text-center text-muted-foreground py-8">
                Nenhuma versão anterior encontrada. As versões são salvas quando você aplica correções com IA.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AICreatives;
