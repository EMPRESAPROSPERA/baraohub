import { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, FabricText, Rect, Line, IText, FabricImage } from "fabric";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/core/ui/library/dialog";
import { Type, Image as ImageIcon, Square, Minus, Table as TableIcon, Save, X, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import type { PDFTemplate, PDFElement } from "../utils/PDFRendererEngine";
import { TABLES } from "@/core/utils/supabase-tables";

interface PDFTemplateDesignerProps {
  isOpen: boolean;
  onClose: () => void;
  templateId?: string; // If editing an existing template
  onSave?: (templateId: string) => void;
}

const A4_MM_WIDTH = 210;
const A4_MM_HEIGHT = 297;
const SCALE_FACTOR = 3; // 1mm = 3px on screen

const SYSTEM_VARIABLES = [
  "{{customer_name}}",
  "{{customer_phone}}",
  "{{customer_document}}",
  "{{customer_address}}",
  "{{valid_until}}",
  "{{payment_terms}}",
  "{{notes}}",
  "{{company_cnpj}}",
  "{{created_at}}",
  "{{total}}",
  "{{number}}"
];

export const PDFTemplateDesigner = ({ isOpen, onClose, templateId, onSave }: PDFTemplateDesignerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [selectedObject, setSelectedObject] = useState<any>(null);
  const [templateName, setTemplateName] = useState("Novo Template");
  const { companyData } = useCompanyScope();
  const { toast } = useToast();

  useEffect(() => {
    if (!canvasRef.current || !isOpen) return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: A4_MM_WIDTH * SCALE_FACTOR,
      height: A4_MM_HEIGHT * SCALE_FACTOR,
      backgroundColor: "#ffffff",
    });

    canvas.on('selection:created', (e) => setSelectedObject(e.selected?.[0]));
    canvas.on('selection:updated', (e) => setSelectedObject(e.selected?.[0]));
    canvas.on('selection:cleared', () => setSelectedObject(null));

    setFabricCanvas(canvas);

    if (templateId) {
        loadTemplate(templateId, canvas);
    }

    return () => {
      canvas.dispose();
    };
  }, [isOpen, templateId]);

  const loadTemplate = async (id: string, canvas: FabricCanvas) => {
    const { data, error } = await supabase
      .from('mod_comercial_pdf_templates')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      toast({ title: "Erro ao carregar template", description: error.message, variant: "destructive" });
      return;
    }

    setTemplateName(data.name);
    const content = data.content as PDFTemplate;
    
    // Clear canvas and rebuild from elements
    canvas.clear();
    canvas.backgroundColor = "#ffffff";
    
    // Reconstruct fabric objects from elements (simplified version)
    // In a real app, this would be more robust
    content.elements.forEach(el => {
        let obj;
        if (el.type === 'text') {
            obj = new IText(el.content || '', {
                left: (el.x || 0) * SCALE_FACTOR,
                top: (el.y || 0) * SCALE_FACTOR,
                fontSize: (el.fontSize || 10) * SCALE_FACTOR,
                fill: el.color || "#000000",
                fontFamily: "Helvetica",
                fontWeight: el.fontStyle?.includes('bold') ? 'bold' : 'normal',
                fontStyle: el.fontStyle?.includes('italic') ? 'italic' : 'normal',
            });
        } else if (el.type === 'rect') {
            obj = new Rect({
                left: (el.x || 0) * SCALE_FACTOR,
                top: (el.y || 0) * SCALE_FACTOR,
                width: (el.width || 10) * SCALE_FACTOR,
                height: (el.height || 10) * SCALE_FACTOR,
                fill: el.color || "#cccccc",
                stroke: "#000000",
                strokeWidth: 1
            });
        }
        if (obj) {
            obj.set({ data: { type: el.type, id: el.id } });
            canvas.add(obj);
        }
    });
    canvas.renderAll();
  };

  const addText = (initialContent = "Texto") => {
    if (!fabricCanvas) return;
    const text = new IText(initialContent, {
      left: 50,
      top: 50,
      fontSize: 12 * SCALE_FACTOR,
      fill: "#000000",
      fontFamily: "Helvetica",
    });
    text.set({ data: { type: 'text' } });
    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
    fabricCanvas.renderAll();
  };

  const addRect = () => {
    if (!fabricCanvas) return;
    const rect = new Rect({
      left: 100,
      top: 100,
      width: 50 * SCALE_FACTOR,
      height: 20 * SCALE_FACTOR,
      fill: "#e0e0e0",
      stroke: "#000000",
      strokeWidth: 1
    });
    rect.set({ data: { type: 'rect' } });
    fabricCanvas.add(rect);
    fabricCanvas.renderAll();
  };

  const addLine = () => {
    if (!fabricCanvas) return;
    const line = new Line([50, 50, 200, 50], {
        stroke: '#000000',
        strokeWidth: 2
    });
    line.set({ data: { type: 'line' } });
    fabricCanvas.add(line);
    fabricCanvas.renderAll();
  };

  const insertVariable = (variable: string) => {
      if (selectedObject && selectedObject instanceof IText) {
          selectedObject.set('text', (selectedObject.text || '') + variable);
          fabricCanvas?.renderAll();
      } else {
          addText(variable);
      }
  };

  const deleteSelected = () => {
      if (!fabricCanvas || !selectedObject) return;
      fabricCanvas.remove(selectedObject);
      fabricCanvas.discardActiveObject();
      fabricCanvas.renderAll();
  };

  const handleSave = async () => {
    if (!fabricCanvas || !companyData?.companyId) return;

    const fabricObjects = fabricCanvas.getObjects();
    const elements: PDFElement[] = fabricObjects.map((obj: any, index: number) => {
        // Map fabric object properties back to our PDFElement schema
        const type = obj.data?.type || 'unknown';
        const el: PDFElement = {
            id: obj.data?.id || `el-${index}`,
            type: type,
            x: (obj.left || 0) / SCALE_FACTOR,
            y: (obj.top || 0) / SCALE_FACTOR,
            width: (obj.width * (obj.scaleX || 1)) / SCALE_FACTOR,
            height: (obj.height * (obj.scaleY || 1)) / SCALE_FACTOR,
        };

        if (type === 'text') {
            el.content = obj.text;
            el.fontSize = (obj.fontSize || 30) / SCALE_FACTOR;
            el.color = obj.fill as string;
            el.fontStyle = (obj.fontWeight === 'bold' ? 'bold' : 'normal') as any;
        }

        return el;
    }).filter(el => el.type !== 'unknown');

    const template: PDFTemplate = {
        name: templateName,
        pageSize: 'a4',
        unit: 'mm',
        elements: elements
    };

    try {
        const payload = {
            hub_company_id: companyData.companyId,
            name: templateName,
            content: template,
            is_active: true
        };

        let result;
        if (templateId) {
            result = await supabase
                .from('mod_comercial_pdf_templates')
                .update(payload)
                .eq('id', templateId);
        } else {
            result = await supabase
                .from('mod_comercial_pdf_templates')
                .insert([payload])
                .select()
                .single();
        }

        if (result.error) throw result.error;

        toast({ title: "Template salvo com sucesso!" });
        if (onSave) onSave(templateId || (result.data as any).id);
        onClose();
    } catch (error: any) {
        toast({ title: "Erro ao salvar template", description: error.message, variant: "destructive" });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] w-[1200px] h-[90vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="p-4 border-b">
          <div className="flex items-center justify-between gap-4">
            <DialogTitle>Designer de Template PDF</DialogTitle>
            <div className="flex items-center gap-2">
                <Input 
                    value={templateName} 
                    onChange={(e) => setTemplateName(e.target.value)} 
                    className="w-64" 
                    placeholder="Nome do Template"
                />
                <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700">
                    <Save className="h-4 w-4 mr-2" />
                    Salvar
                </Button>
                <Button variant="ghost" onClick={onClose}>
                    <X className="h-4 w-4" />
                </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 flex overflow-hidden">
          {/* Toolbar Esquerda */}
          <div className="w-64 border-r bg-muted/5 p-4 flex flex-col gap-6">
            <div className="space-y-3">
              <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Elementos</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => addText()} className="flex flex-col h-16 gap-1">
                  <Type className="h-4 w-4" />
                  <span className="text-[10px]">Texto</span>
                </Button>
                <Button variant="outline" size="sm" onClick={addRect} className="flex flex-col h-16 gap-1">
                  <Square className="h-4 w-4" />
                  <span className="text-[10px]">Retângulo</span>
                </Button>
                <Button variant="outline" size="sm" onClick={addLine} className="flex flex-col h-16 gap-1">
                  <Minus className="h-4 w-4" />
                  <span className="text-[10px]">Linha</span>
                </Button>
                <Button variant="outline" size="sm" onClick={() => {}} className="flex flex-col h-16 gap-1 disabled:opacity-50" disabled>
                  <TableIcon className="h-4 w-4" />
                  <span className="text-[10px]">Tabela</span>
                </Button>
              </div>
            </div>

            <div className="space-y-3 flex-1 overflow-y-auto">
              <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Variáveis de Sistema</Label>
              <div className="flex flex-col gap-1">
                  {SYSTEM_VARIABLES.map(v => (
                      <Button 
                        key={v} 
                        variant="ghost" 
                        size="sm" 
                        className="justify-start text-[11px] h-7 px-2 hover:bg-muted"
                        onClick={() => insertVariable(v)}
                      >
                          <Plus className="h-3 w-3 mr-2" />
                          {v.replace('{{', '').replace('}}', '')}
                      </Button>
                  ))}
              </div>
            </div>

            {selectedObject && (
                <div className="pt-4 border-t">
                    <Button variant="destructive" size="sm" onClick={deleteSelected} className="w-full">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Remover Selecionado
                    </Button>
                </div>
            )}
          </div>

          {/* Canvas Central */}
          <div className="flex-1 bg-muted/20 p-8 overflow-auto flex justify-center items-start">
            <div className="shadow-2xl border bg-white relative">
              <canvas ref={canvasRef} />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PDFTemplateDesigner;
