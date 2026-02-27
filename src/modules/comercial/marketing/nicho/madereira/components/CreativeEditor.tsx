import { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, FabricImage, FabricText, Rect } from "fabric";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Download, Image, Link, Save, Square, Type } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { getColorValue } from "@/modules/comercial/crm/utils/colorMappings";

interface CreativeEditorProps {
  isOpen: boolean;
  onClose: () => void;
  creative: {
    id: string;
    image_url?: string;
    description: string;
    format: string;
  };
  onSave: (updatedImageUrl: string) => void;
}

export const CreativeEditor = ({ isOpen, onClose, creative, onSave }: CreativeEditorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [selectedObject, setSelectedObject] = useState<unknown>(null);
  const [linkUrl, setLinkUrl] = useState("");
  const { toast } = useToast();

  const getDimensions = () => {
    switch (creative.format) {
      case 'stories':
      case 'reels':
        return { width: 1080, height: 1920 };
      case 'landscape':
        return { width: 1920, height: 1080 };
      default: // feed
        return { width: 1080, height: 1080 };
    }
  };

  useEffect(() => {
    if (!canvasRef.current || !isOpen) return;

    const dimensions = getDimensions();
    const canvas = new FabricCanvas(canvasRef.current, {
      width: dimensions.width,
      height: dimensions.height,
      backgroundColor: "#ffffff",
    });

    // Carregar imagem base se existir
    if (creative.image_url) {
      FabricImage.fromURL(creative.image_url).then((img) => {
        img.scaleToWidth(dimensions.width);
        img.scaleToHeight(dimensions.height);
        img.set({ selectable: false });
        canvas.add(img);
        canvas.renderAll();
      });
    }

    canvas.on('selection:created', (e) => {
      setSelectedObject(e.selected?.[0]);
    });

    canvas.on('selection:updated', (e) => {
      setSelectedObject(e.selected?.[0]);
    });

    canvas.on('selection:cleared', () => {
      setSelectedObject(null);
      setLinkUrl("");
    });

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, [isOpen, creative.image_url]);

  const addText = () => {
    if (!fabricCanvas) return;

    const text = new FabricText("Clique para editar", {
      left: 100,
      top: 100,
      fontSize: 40,
      fill: "#000000",
      fontFamily: "Arial",
    });

    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
    fabricCanvas.renderAll();

    toast({
      title: "Texto adicionado",
      description: "Clique duas vezes para editar o texto",
    });
  };

  const addLink = () => {
    if (!selectedObject || !linkUrl) {
      toast({
        title: "Erro",
        description: "Selecione um elemento e digite a URL",
        variant: "destructive",
      });
      return;
    }

    selectedObject.set({
      data: { link: linkUrl },
      stroke: "#0066cc",
      strokeWidth: 2,
    });

    fabricCanvas?.renderAll();

    toast({
      title: "Link adicionado",
      description: `Link configurado: ${linkUrl}`,
    });

    setLinkUrl("");
  };

  const addShape = () => {
    if (!fabricCanvas) return;

    const rect = new Rect({
      left: 150,
      top: 150,
      fill: getColorValue('--color-primary'),
      width: 200,
      height: 100,
      rx: 10,
      ry: 10,
    });

    fabricCanvas.add(rect);
    fabricCanvas.setActiveObject(rect);
    fabricCanvas.renderAll();
  };

  const handleSave = async () => {
    if (!fabricCanvas) return;

    try {
      // Exportar canvas como imagem
      const dataURL = fabricCanvas.toDataURL({
        multiplier: 1,
        format: 'png',
        quality: 1,
      });

      // Converter para blob
      const blob = await fetch(dataURL).then(r => r.blob());

      // Upload para storage
      const fileName = `creative-${creative.id}-${Date.now()}.png`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('marketing-creatives')
        .upload(fileName, blob, {
          contentType: 'image/png',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // Obter URL pública
      const { data: { publicUrl } } = supabase.storage
        .from('marketing-creatives')
        .getPublicUrl(fileName);

      // Atualizar registro no banco
      const { error: updateError } = await supabase
        .from('generated_creatives')
        .update({ image_url: publicUrl })
        .eq('id', creative.id);

      if (updateError) throw updateError;

      toast({
        title: "Criativo salvo!",
        description: "Suas alterações foram salvas com sucesso",
      });

      onSave(publicUrl);
      onClose();
    } catch (error: unknown) {
      console.error('Erro ao salvar criativo:', error);
      toast({
        title: "Erro ao salvar",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDownload = () => {
    if (!fabricCanvas) return;

    const dataURL = fabricCanvas.toDataURL({
      multiplier: 1,
      format: 'png',
      quality: 1,
    });

    const link = document.createElement('a');
    link.download = `criativo-${creative.id}.png`;
    link.href = dataURL;
    link.click();

    toast({
      title: "Download iniciado",
      description: "Seu criativo está sendo baixado",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editor de Criativo</DialogTitle>
        </DialogHeader>

        <div className="flex gap-4">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 w-64 border-r pr-4">
            <div className="space-y-2">
              <Label>Ferramentas</Label>
              <div className="flex flex-col gap-2">
                <Button variant="outline" onClick={addText} className="justify-start">
                  <Type className="h-4 w-4 mr-2" />
                  Adicionar Texto
                </Button>
                <Button variant="outline" onClick={addShape} className="justify-start">
                  <Square className="h-4 w-4 mr-2" />
                  Adicionar Forma
                </Button>
              </div>
            </div>

            {selectedObject && (
              <div className="space-y-2">
                <Label>Adicionar Link</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="https://exemplo.com"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                  />
                  <Button size="sm" onClick={addLink}>
                    <Link className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 mt-auto">
              <Button onClick={handleSave} className="w-full">
                <Save className="h-4 w-4 mr-2" />
                Salvar Alterações
              </Button>
              <Button variant="outline" onClick={handleDownload} className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Baixar
              </Button>
            </div>
          </div>

          {/* Canvas */}
          <div className="flex-1 overflow-auto">
            <div className="border rounded-lg p-4 bg-muted/20 inline-block">
              <canvas ref={canvasRef} className="max-w-full h-auto" />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CreativeEditor;