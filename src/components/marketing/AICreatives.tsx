import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ImagePlus, Download, RefreshCw, Loader2, Edit, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { CreativeEditor } from "./CreativeEditor";

const AICreatives = () => {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCreatives, setGeneratedCreatives] = useState<any[]>([]);
  const [modificationRequests, setModificationRequests] = useState<{[key: string]: string}>({});
  const [editingCreative, setEditingCreative] = useState<any>(null);
  const [formData, setFormData] = useState({
    creativeType: 'image',
    format: 'feed',
    description: '',
    style: 'Moderno'
  });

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
          style: formData.style
        }
      });

      if (error) throw error;

      setGeneratedCreatives(prev => [...prev, data.creative]);
      
      toast({
        title: "Criativo gerado!",
        description: "Seu criativo está pronto para download",
      });
    } catch (error: any) {
      console.error('Erro ao gerar criativo:', error);
      toast({
        title: "Erro ao gerar criativo",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  }, [formData, toast]);

  const handleDownload = useCallback((imageUrl: string) => {
    window.open(imageUrl, '_blank');
  }, []);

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
          description: `${creative.description}. MODIFICAÇÃO: ${modRequest}`,
          style: creative.style,
          base_image_url: creative.image_url
        }
      });

      if (error) throw error;

      setGeneratedCreatives(prev => [...prev, data.creative]);
      setModificationRequests(prev => ({ ...prev, [creativeId]: '' }));
      
      toast({
        title: "Criativo modificado!",
        description: "Seu criativo foi gerado com as alterações solicitadas",
      });
    } catch (error: any) {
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

  const handleSaveEditedCreative = useCallback((updatedImageUrl: string) => {
    setGeneratedCreatives(prev => 
      prev.map(c => c.id === editingCreative?.id ? { ...c, image_url: updatedImageUrl } : c)
    );
    setEditingCreative(null);
  }, [editingCreative]);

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
            <label className="text-sm font-medium">Descrição do Criativo</label>
            <Input 
              placeholder="Ex: Mulher usando produto fitness, fundo colorido, estilo moderno..." 
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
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

          <Button className="w-full" onClick={handleGenerate} disabled={isGenerating}>
            {isGenerating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4 mr-2" />
            )}
            Gerar Criativo
          </Button>
        </CardContent>
      </Card>

      {generatedCreatives.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Preencha os campos acima e clique em "Gerar Criativo" para criar imagens com IA
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {generatedCreatives.map((creative, index) => (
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
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => setEditingCreative(creative)}
                >
                  <Pencil className="h-4 w-4 mr-2" />
                  Editar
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
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={handleGenerate}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Variação
                </Button>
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
    </div>
  );
};

export default AICreatives;
