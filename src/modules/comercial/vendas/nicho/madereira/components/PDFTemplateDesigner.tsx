import { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, FabricText, Rect, Line, Textbox, FabricImage, Group as FabricGroup } from "fabric";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/core/ui/library/dialog";
import { 
    Type, Image as ImageIcon, Square, Minus, Table as TableIcon, Save, X, 
    Plus, Trash2, Settings2, Move, Palette, Type as TypeIcon,
    Eye, EyeOff, Lock, Unlock, AlignLeft, AlignCenter, AlignRight,
    ArrowUp, ArrowDown, Bold, Italic, Copy, Layers,
    ChevronUp, ChevronDown, Check,
    AlignVerticalJustifyStart as AlignTop,
    AlignVerticalJustifyEnd as AlignBottom,
    AlignVerticalJustifyCenter as CenterVertical,
    AlignHorizontalJustifyCenter as CenterHorizontal,
    Group, Ungroup
} from "lucide-react";
import { Slider } from "@/core/ui/library/slider";
import { 
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/core/ui/library/popover";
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
const SCALE_FACTOR = 4; // 1mm = 4px on screen

const SYSTEM_VARIABLES = [
  "{{customer_name}}",
  "{{customer_phone}}",
  "{{customer_email}}",
  "{{customer_document}}",
  "{{customer_address}}",
  "{{number}}",
  "{{created_at}}",
  "{{valid_until}}",
  "{{total}}",
  "{{payment_terms}}",
  "{{observations}}",
  "{{company_cnpj}}",
  "{{items_table}}"
];

const COLORS = [
    "#000000", "#ffffff", "#800020", "#333333", "#666666", 
    "#dc2626", "#ea580c", "#d97706", "#65a30d", "#059669", 
    "#0891b2", "#0284c7", "#2563eb", "#7c3aed", "#c026d3"
];

export const PDFTemplateDesigner = ({ isOpen, onClose, templateId, onSave }: PDFTemplateDesignerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [selectedObject, setSelectedObject] = useState<any>(null);
  const [templateName, setTemplateName] = useState("Novo Template");
  const { data: companyData } = useCompanyScope();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [isCanvasReady, setIsCanvasReady] = useState(false);

  // Tools state
  const [activeColor, setActiveColor] = useState("#000000");
  const [activeStrokeWidth, setActiveStrokeWidth] = useState(1);
  const [activeFontSize, setActiveFontSize] = useState(12);
  const [layers, setLayers] = useState<any[]>([]);

  // Helper to get dimensions
  const getDimensions = (orient: 'portrait' | 'landscape') => {
    return {
        width: (orient === 'portrait' ? A4_MM_WIDTH : A4_MM_HEIGHT) * SCALE_FACTOR,
        height: (orient === 'portrait' ? A4_MM_HEIGHT : A4_MM_WIDTH) * SCALE_FACTOR
    };
  };

  useEffect(() => {
    if (!isOpen) { 
        setFabricCanvas(null);
        setIsCanvasReady(false);
        return; 
    }

    let canvasInstance: FabricCanvas | null = null;
    let timer: NodeJS.Timeout;

    const initCanvas = () => {
        if (!canvasRef.current) return;

        console.log("Initializing Fabric Canvas...");
        const { width, height } = getDimensions(orientation);
        
        canvasInstance = new FabricCanvas(canvasRef.current, {
            width: width,
            height: height,
            backgroundColor: "#ffffff",
        });

        const syncLayers = () => {
            if (!canvasInstance) return;
            const objs = [...canvasInstance.getObjects()].reverse(); // Reverse to show top layer first
            setLayers(objs);
        };

        canvasInstance.on('selection:created', (e) => setSelectedObject(e.selected?.[0]));
        canvasInstance.on('selection:updated', (e) => setSelectedObject(e.selected?.[0]));
        canvasInstance.on('selection:cleared', () => setSelectedObject(null));
        canvasInstance.on('object:added', syncLayers);
        canvasInstance.on('object:removed', syncLayers);
        canvasInstance.on('object:modified', syncLayers);

        setFabricCanvas(canvasInstance);
        syncLayers();
        setIsCanvasReady(true);

        if (templateId) {
            loadTemplate(templateId, canvasInstance);
        }
    };

    // Small delay to ensure Dialog content is fully mounted/animated
    timer = setTimeout(initCanvas, 100);

    const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.key === 'Delete' || e.key === 'Backspace') && canvasInstance) {
            const activeObject = canvasInstance.getActiveObject();
            if (activeObject && (!(activeObject instanceof Textbox) || !activeObject.isEditing)) {
                canvasInstance.remove(activeObject);
                canvasInstance.discardActiveObject();
                canvasInstance.renderAll();
                setSelectedObject(null);
            }
        }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      if (canvasInstance) {
        try {
            canvasInstance.dispose();
        } catch (e) {
            console.error("Error disposing canvas", e);
        }
      }
      setFabricCanvas(null);
      setIsCanvasReady(false);
    };
  }, [isOpen, templateId, orientation]); // Re-init when orientation changes

  const loadTemplate = async (id: string, canvas: FabricCanvas) => {
    // ... existing load logic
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
    
    // Set orientation from template if exists
    if (content.orientation && content.orientation !== orientation) {
        setOrientation(content.orientation);
        // The effect will re-run, so we might return here to avoid double loading
        // But for simplicity let's let it re-run or just set it
        return; 
        // Returning here causes the effect to trigger re-init with new orientation, 
        // and THEN loadTemplate will be called again with correct canvas size. 
        // This is safer than resizing existing canvas manually.
    }

    // Clear canvas and rebuild from elements
    canvas.clear();
    canvas.backgroundColor = "#ffffff";
    
    // Reconstruct fabric objects from elements
    content.elements.forEach(el => {
        let obj: any;
        if (el.type === 'text') {
            obj = new Textbox(el.content || '', {
                left: (el.x || 0) * SCALE_FACTOR,
                top: (el.y || 0) * SCALE_FACTOR,
                fontSize: (el.fontSize || 10) * SCALE_FACTOR,
                fill: el.color || "#000000",
                fontFamily: "Helvetica",
                width: (el.width || 100) * SCALE_FACTOR,
                fontWeight: el.fontStyle === 'bold' ? 'bold' : 'normal',
                fontStyle: el.fontStyle === 'italic' ? 'italic' : 'normal',
            });
        } else if (el.type === 'rect') {
            obj = new Rect({
                left: (el.x || 0) * SCALE_FACTOR,
                top: (el.y || 0) * SCALE_FACTOR,
                width: (el.width || 10) * SCALE_FACTOR,
                height: (el.height || 10) * SCALE_FACTOR,
                fill: el.color || "#cccccc",
                stroke: el.color === 'transparent' ? 'transparent' : "#000000",
                strokeWidth: (el.lineWidth || 1) * SCALE_FACTOR
            });
        } else if (el.type === 'line') {
            obj = new Line([0, 0, (el.width || 50) * SCALE_FACTOR, (el.height || 0) * SCALE_FACTOR], {
                left: (el.x || 0) * SCALE_FACTOR,
                top: (el.y || 0) * SCALE_FACTOR,
                stroke: el.color || "#000000",
                strokeWidth: (el.lineWidth || 1) * SCALE_FACTOR
            });
        } else if (el.type === 'table') {
            obj = new Rect({
                left: (el.x || 0) * SCALE_FACTOR,
                top: (el.y || 0) * SCALE_FACTOR,
                width: (el.width || 180) * SCALE_FACTOR,
                height: (el.height || 40) * SCALE_FACTOR,
                fill: "rgba(34, 139, 34, 0.1)",
                stroke: "#228b22",
                strokeWidth: 2,
                strokeDashArray: [5, 5]
            });
            const tableLabel = new FabricText("Área da Tabela de Itens {{items_table}}", {
                left: (el.x || 0) * SCALE_FACTOR + 10,
                top: (el.y || 0) * SCALE_FACTOR + 10,
                fontSize: 10 * SCALE_FACTOR,
                fill: "#228b22",
                selectable: false
            });
            canvas.add(tableLabel);
        } else if (el.type === 'image' && el.src) {
            FabricImage.fromURL(el.src).then((img) => {
                img.set({
                    left: (el.x || 0) * SCALE_FACTOR,
                    top: (el.y || 0) * SCALE_FACTOR,
                    scaleX: ((el.width || 50) * SCALE_FACTOR) / (img.width || 1),
                    scaleY: ((el.height || 50) * SCALE_FACTOR) / (img.height || 1),
                    data: { type: 'image', id: el.id, src: el.src }
                });
                canvas.add(img);
                canvas.renderAll();
            });
            return;
        }

        if (obj) {
            obj.set({ data: { type: el.type, id: el.id } });
            canvas.add(obj);
        }
    });
    canvas.renderAll();
  };

  const addText = (content: string = "Novo Texto") => {
    if (!fabricCanvas) return;
    const text = new Textbox(content, {
      left: 100,
      top: 100,
      width: 200,
      fontSize: activeFontSize * SCALE_FACTOR,
      fill: activeColor,
      fontFamily: "Helvetica",
    });
    text.set({ data: { type: 'text', id: `text-${Date.now()}` } });
    fabricCanvas.add(text);
    fabricCanvas.setActiveObject(text);
    fabricCanvas.renderAll();
  };

  const addRect = () => {
    if (!fabricCanvas) return;
    const rect = new Rect({
      left: 100,
      top: 100,
      width: 100 * SCALE_FACTOR,
      height: 50 * SCALE_FACTOR,
      fill: activeColor,
      strokeWidth: activeStrokeWidth,
      stroke: "#000000",
    });
    rect.set({ data: { type: 'rect', id: `rect-${Date.now()}` } });
    fabricCanvas.add(rect);
    fabricCanvas.setActiveObject(rect);
    fabricCanvas.renderAll();
  };

  const addLine = () => {
    if (!fabricCanvas) return;
    const line = new Line([50, 50, 200, 50], {
      left: 100,
      top: 100,
      stroke: activeColor,
      strokeWidth: activeStrokeWidth * SCALE_FACTOR,
    });
    line.set({ data: { type: 'line', id: `line-${Date.now()}` } });
    fabricCanvas.add(line);
    fabricCanvas.setActiveObject(line);
    fabricCanvas.renderAll();
  };

  const addTable = () => {
    if (!fabricCanvas) return;
    // For now, represent table as a special rect with a label
    const group = new Rect({
        left: 100,
        top: 100,
        width: 180 * SCALE_FACTOR,
        height: 40 * SCALE_FACTOR,
        fill: "rgba(34, 139, 34, 0.1)",
        stroke: "#228b22",
        strokeWidth: 2,
        strokeDashArray: [5, 5]
    });

    const label = new FabricText("Área da Tabela de Itens {{items_table}}", {
        left: 110,
        top: 110,
        fontSize: 10 * SCALE_FACTOR,
        fill: "#228b22",
        selectable: false
    });

    group.set({ data: { type: 'table', id: `table-${Date.now()}` } });
    fabricCanvas.add(group);
    fabricCanvas.add(label); // Keep them separate or use a group if Fabric 6 supports it easily
    fabricCanvas.setActiveObject(group);
    fabricCanvas.renderAll();
  };

  const insertVariable = (variable: string) => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject();
    
    if (activeObject instanceof Textbox) {
        // Append to existing textbox
        const currentText = activeObject.text || '';
        activeObject.set('text', currentText + variable);
        fabricCanvas.renderAll();
    } else {
        // Create new textbox
        addText(variable);
    }
  };

  const addImage = () => {
    fileInputRef.current?.click();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !fabricCanvas) return;

    const reader = new FileReader();
    reader.onload = (f) => {
        const data = f.target?.result as string;
        FabricImage.fromURL(data).then((img) => {
            img.set({
                left: 100,
                top: 100,
                scaleX: 0.5,
                scaleY: 0.5,
                data: { type: 'image', id: `img-${Date.now()}`, src: data }
            });
            fabricCanvas.add(img);
            fabricCanvas.renderAll();
        });
    };
    reader.readAsDataURL(file);
  };

  const deleteSelected = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject();
    if (activeObject) {
        if (activeObject.type === 'activeSelection') {
            (activeObject as any).forEachObject((obj: any) => fabricCanvas.remove(obj));
            fabricCanvas.discardActiveObject();
        } else {
            fabricCanvas.remove(activeObject);
        }
        fabricCanvas.renderAll();
        setSelectedObject(null);
    }
  };

  const groupObjects = () => {
    if (!fabricCanvas) return;
    const activeObjects = fabricCanvas.getActiveObjects();
    if (activeObjects.length > 1) {
      const group = new FabricGroup(activeObjects);
      activeObjects.forEach(obj => fabricCanvas.remove(obj));
      fabricCanvas.add(group);
      fabricCanvas.setActiveObject(group);
      fabricCanvas.renderAll();
      setLayers([...fabricCanvas.getObjects()].reverse());
    }
  };

  const ungroupObjects = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject();
    if (activeObject instanceof FabricGroup) {
      const objects = activeObject.removeAll() as any[];
      fabricCanvas.remove(activeObject);
      objects.forEach(obj => fabricCanvas.add(obj));
      fabricCanvas.renderAll();
      setLayers([...fabricCanvas.getObjects()].reverse());
    }
  };

  const updateSelectedProperty = (property: string, value: any) => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject();
    if (!activeObject) return;

    if (property === 'fill') {
        activeObject.set('fill', value);
    } else if (property === 'stroke') {
        activeObject.set('stroke', value);
    } else if (property === 'strokeWidth') {
        activeObject.set('strokeWidth', value * SCALE_FACTOR);
    } else if (property === 'fontSize') {
        activeObject.set('fontSize', value * SCALE_FACTOR);
    } else if (property === 'opacity') {
        activeObject.set('opacity', value);
    } else if (property === 'angle') {
        activeObject.set('angle', value);
    } else if (property === 'left') {
        activeObject.set('left', value * SCALE_FACTOR);
    } else if (property === 'top') {
        activeObject.set('top', value * SCALE_FACTOR);
    } else if (property === 'width') {
        activeObject.set('width', value * SCALE_FACTOR);
    } else if (property === 'height') {
        activeObject.set('height', value * SCALE_FACTOR);
    }

    fabricCanvas.renderAll();
    setSelectedObject({...activeObject});
  };

  const alignObject = (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject();
    if (!activeObject) return;

    const { width, height } = getDimensions(orientation);

    switch (alignment) {
        case 'left': activeObject.set('left', 0); break;
        case 'center': activeObject.set('left', (width - (activeObject.width * activeObject.scaleX)) / 2); break;
        case 'right': activeObject.set('left', width - (activeObject.width * activeObject.scaleX)); break;
        case 'top': activeObject.set('top', 0); break;
        case 'middle': activeObject.set('top', (height - (activeObject.height * activeObject.scaleY)) / 2); break;
        case 'bottom': activeObject.set('top', height - (activeObject.height * activeObject.scaleY)); break;
    }

    fabricCanvas.renderAll();
    setSelectedObject({...activeObject});
  };

  const duplicateSelected = () => {
    if (!fabricCanvas) return;
    const activeObject = fabricCanvas.getActiveObject();
    if (!activeObject) return;

    activeObject.clone().then((cloned: any) => {
        fabricCanvas.discardActiveObject();
        cloned.set({
            left: cloned.left + 10,
            top: cloned.top + 10,
            evented: true,
        });
        if (cloned.type === 'activeSelection') {
            cloned.canvas = fabricCanvas;
            cloned.forEachObject((obj: any) => fabricCanvas.add(obj));
            cloned.setCoords();
        } else {
            fabricCanvas.add(cloned);
        }
        fabricCanvas.setActiveObject(cloned);
        fabricCanvas.renderAll();
    });
  };

  const toggleLayerVisibility = (obj: any) => {
    obj.set('visible', !obj.visible);
    fabricCanvas?.renderAll();
    setLayers([...layers]);
  };

  const toggleLayerLock = (obj: any) => {
    const isLocked = !obj.selectable;
    obj.set({
        selectable: isLocked,
        evented: isLocked,
        lockMovementX: !isLocked,
        lockMovementY: !isLocked,
        lockRotation: !isLocked,
        lockScalingX: !isLocked,
        lockScalingY: !isLocked,
    });
    fabricCanvas?.renderAll();
    setLayers([...layers]);
  };

  const moveLayer = (obj: any, direction: 'up' | 'down') => {
    if (direction === 'up') fabricCanvas?.bringObjectForward(obj);
    else fabricCanvas?.sendObjectBackwards(obj);
    fabricCanvas?.renderAll();
    setLayers([...(fabricCanvas?.getObjects() || [])].reverse());
  };

  const toggleOrientation = () => {
    setOrientation(prev => prev === 'portrait' ? 'landscape' : 'portrait');
  };

  const handleSave = async () => {
    if (!fabricCanvas || !companyData?.companyId) return;

    const fabricObjects = fabricCanvas.getObjects();
    const elements: PDFElement[] = fabricObjects.map((obj: any, index: number) => {
        const type = obj.data?.type || (obj.type === 'textbox' ? 'text' : obj.type);
        const el: PDFElement = {
            id: obj.data?.id || `el-${index}`,
            type: type as any,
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

        if (type === 'image' && obj.data?.src) {
            el.src = obj.data.src;
        }

        if (type === 'rect') {
            el.color = obj.fill as string;
            el.fill = true;
            el.lineWidth = (obj.strokeWidth || 0) / SCALE_FACTOR;
        }

        if (type === 'line') {
            el.color = obj.stroke as string;
            el.lineWidth = (obj.strokeWidth || 0) / SCALE_FACTOR;
        }

        if (type === 'table') {
            el.tableData = {
                columns: ['Produto', 'Qtd', 'Preço Unit', 'Total'],
                dataKey: 'quote_items'
            };
        }

        return el;
    }).filter(el => el.type !== 'text' || el.content !== "Área da Tabela de Itens {{items_table}}");

    const template: PDFTemplate = {
        name: templateName,
        pageSize: 'a4',
        orientation: orientation,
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
      <DialogContent className="max-w-[99vw] w-[1550px] h-[95vh] overflow-hidden flex flex-col p-0 bg-background border-none">
        <DialogHeader className="px-6 py-4 border-b bg-muted/30">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                    <Layers className="h-5 w-5 text-primary" />
                </div>
                <div>
                    <DialogTitle className="text-xl">Template Designer Pro</DialogTitle>
                    <p className="text-xs text-muted-foreground font-medium">Editor Visual de Documentos</p>
                </div>
            </div>
            
            <div className="flex items-center gap-3">
                <div className="flex items-center bg-muted/50 rounded-lg p-1 border">
                    <Button variant={orientation === 'portrait' ? 'secondary' : 'ghost'} size="sm" onClick={() => setOrientation('portrait')} className="h-8 text-xs">
                        Retrato
                    </Button>
                    <Button variant={orientation === 'landscape' ? 'secondary' : 'ghost'} size="sm" onClick={() => setOrientation('landscape')} className="h-8 text-xs">
                        Paisagem
                    </Button>
                </div>
                <Input 
                    value={templateName} 
                    onChange={(e) => setTemplateName(e.target.value)} 
                    className="w-64 h-9 bg-background focus-visible:ring-primary" 
                    placeholder="Nome do documento..."
                />
                <Button onClick={handleSave} className="bg-primary hover:bg-primary/90 h-9 px-6 shadow-sm">
                    <Save className="h-4 w-4 mr-2" />
                    Salvar Template
                </Button>
                <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-destructive/10 hover:text-destructive">
                    <X className="h-5 w-5" />
                </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 flex overflow-hidden bg-muted/10">
          {/* BARRA DE FERRAMENTAS ESQUERDA */}
          <div className="w-64 border-r bg-background flex flex-col overflow-hidden shadow-sm">
            <div className="p-4 flex flex-col gap-6 overflow-y-auto">
                <div className="space-y-4">
                    <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1">Inserir Elementos</Label>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { icon: Type, label: 'Texto', onClick: () => addText() },
                            { icon: Square, label: 'Forma', onClick: addRect },
                            { icon: Minus, label: 'Linha', onClick: addLine },
                            { icon: ImageIcon, label: 'Imagem', onClick: addImage },
                            { icon: TableIcon, label: 'Tabela', onClick: addTable }
                        ].map((tool, i) => (
                            <Button 
                                key={i}
                                variant="outline" 
                                className="flex flex-col h-20 gap-2 border-dashed hover:border-primary hover:bg-primary/5 transition-all group"
                                onClick={tool.onClick}
                            >
                                <tool.icon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                                <span className="text-[11px] font-medium">{tool.label}</span>
                            </Button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4 pt-6 border-t">
                    <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1 flex items-center gap-2">
                        <Plus className="h-3 w-3" /> Variáveis Dinâmicas
                    </Label>
                    <div className="flex flex-col gap-1.5 pr-2">
                        {SYSTEM_VARIABLES.map(v => (
                            <Button 
                                key={v} 
                                variant="ghost" 
                                className="justify-start text-[11px] h-8 px-3 hover:bg-primary/5 hover:text-primary transition-all rounded-md border border-transparent hover:border-primary/20 bg-muted/20"
                                onClick={() => insertVariable(v)}
                            >
                                <code className="text-primary/70">{v}</code>
                            </Button>
                        ))}
                    </div>
                </div>
            </div>
          </div>

          {/* ÁREA CENTRAL - CANVAS */}
          <div className="flex-1 bg-muted/30 p-6 overflow-auto flex justify-center items-start scrollbar-hide">
            <input 
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <div className="shadow-[0_0_50px_-12px_rgba(0,0,0,0.25)] relative transition-all duration-300 hover:shadow-[0_0_60px_-12px_rgba(0,0,0,0.3)]">
                <canvas ref={canvasRef} className="rounded-sm" />
                
                {/* HUD informativo de dimensões */}
                <div className="absolute -bottom-8 right-0 text-[10px] text-muted-foreground font-mono flex gap-4">
                    <span>L: {orientation === 'portrait' ? '210' : '297'}mm</span>
                    <span>A: {orientation === 'portrait' ? '297' : '210'}mm</span>
                </div>
            </div>
          </div>

          {/* PAINEL DIREITO - PROPRIEDADES E LAYERS */}
          <div className="w-72 border-l bg-background flex flex-col overflow-hidden shadow-sm">
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* SEÇÃO 1: PROPRIEDADES */}
                <div className="flex-1 overflow-y-auto p-5 space-y-6">
                    {selectedObject ? (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                            <div className="flex items-center justify-between">
                                <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Ajustes do Objeto</Label>
                                <div className="flex gap-1">
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={groupObjects} title="Agrupar">
                                        <Group className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={ungroupObjects} title="Desagrupar">
                                        <Ungroup className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={duplicateSelected} title="Duplicar">
                                        <Copy className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10" onClick={deleteSelected} title="Excluir">
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </div>

                            {/* Alinhamento Rápido */}
                            <div className="grid grid-cols-6 gap-1 p-1 bg-muted/40 rounded-lg border">
                                <Button variant="ghost" size="icon" className="h-8 w-full" onClick={() => alignObject('left')} title="Alinhar Esquerda">
                                    <AlignLeft className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-full" onClick={() => alignObject('center')} title="Centralizar Horizontal">
                                    <CenterHorizontal className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-full" onClick={() => alignObject('right')} title="Alinhar Direita">
                                    <AlignRight className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-full" onClick={() => alignObject('top')} title="Alinhar Topo">
                                    <AlignTop className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-full" onClick={() => alignObject('middle')} title="Centralizar Vertical">
                                    <CenterVertical className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-full" onClick={() => alignObject('bottom')} title="Alinhar Base">
                                    <AlignBottom className="h-4 w-4" />
                                </Button>
                            </div>

                            {/* Transformação */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] text-muted-foreground">Posição X</Label>
                                    <Input 
                                        type="number" 
                                        value={Math.round(selectedObject.left / SCALE_FACTOR)} 
                                        onChange={(e) => updateSelectedProperty('left', Number(e.target.value))}
                                        className="h-8 text-xs"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] text-muted-foreground">Posição Y</Label>
                                    <Input 
                                        type="number" 
                                        value={Math.round(selectedObject.top / SCALE_FACTOR)} 
                                        onChange={(e) => updateSelectedProperty('top', Number(e.target.value))}
                                        className="h-8 text-xs"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] text-muted-foreground">Rotação</Label>
                                    <Input 
                                        type="number" 
                                        value={Math.round(selectedObject.angle || 0)} 
                                        onChange={(e) => updateSelectedProperty('angle', Number(e.target.value))}
                                        className="h-8 text-xs"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-[10px] text-muted-foreground">Opacidade</Label>
                                    <Input 
                                        type="number" 
                                        min="0" max="1" step="0.1"
                                        value={selectedObject.opacity || 1} 
                                        onChange={(e) => updateSelectedProperty('opacity', Number(e.target.value))}
                                        className="h-8 text-xs"
                                    />
                                </div>
                            </div>

                            {/* Cores */}
                            <div className="space-y-3">
                                <Label className="text-[11px] font-semibold">Cores do Tema</Label>
                                <div className="grid grid-cols-6 gap-1.5">
                                    {COLORS.map(c => (
                                        <button 
                                            key={c}
                                            className={`w-full aspect-square rounded-md border-2 transition-transform hover:scale-110 ${selectedObject.fill === c || selectedObject.stroke === c ? 'border-primary ring-2 ring-primary/20 shadow-md' : 'border-background'}`}
                                            style={{ backgroundColor: c }}
                                            onClick={() => {
                                                if (selectedObject.type === 'line') updateSelectedProperty('stroke', c);
                                                else updateSelectedProperty('fill', c);
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Estilo de Texto */}
                            {selectedObject.type === 'textbox' && (
                                <div className="space-y-4 pt-4 border-t">
                                    <div className="flex gap-2">
                                        <Button 
                                            variant={selectedObject.fontWeight === 'bold' ? 'secondary' : 'outline'} 
                                            size="icon" 
                                            className="h-9 w-9"
                                            onClick={() => updateSelectedProperty('fontWeight', selectedObject.fontWeight === 'bold' ? 'normal' : 'bold')}
                                        >
                                            <Bold className="h-4 w-4" />
                                        </Button>
                                        <Button 
                                            variant={selectedObject.fontStyle === 'italic' ? 'secondary' : 'outline'} 
                                            size="icon" 
                                            className="h-9 w-9"
                                            onClick={() => updateSelectedProperty('fontStyle', selectedObject.fontStyle === 'italic' ? 'normal' : 'italic')}
                                        >
                                            <Italic className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center">
                                            <Label className="text-[11px]">Tamanho da Fonte</Label>
                                            <span className="text-[10px] font-mono">{Math.round(selectedObject.fontSize / SCALE_FACTOR)}pt</span>
                                        </div>
                                        <Slider 
                                            value={[selectedObject.fontSize / SCALE_FACTOR]} 
                                            min={6} max={120} step={1}
                                            onValueChange={([v]) => updateSelectedProperty('fontSize', v)}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Estilo de Borda/Linha */}
                            {(selectedObject.type === 'rect' || selectedObject.type === 'line') && (
                                <div className="space-y-4 pt-4 border-t">
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center">
                                            <Label className="text-[11px]">Espessura do Traço</Label>
                                            <span className="text-[10px] font-mono">{Math.round(selectedObject.strokeWidth / SCALE_FACTOR)}px</span>
                                        </div>
                                        <Slider 
                                            value={[selectedObject.strokeWidth / SCALE_FACTOR]} 
                                            min={0} max={20} step={0.5}
                                            onValueChange={([v]) => updateSelectedProperty('strokeWidth', v)}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4 opacity-40">
                            <div className="p-4 bg-muted rounded-full">
                                <Move className="h-8 w-8" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm font-semibold">Nenhum objeto selecionado</p>
                                <p className="text-xs">Selecione um elemento no canvas para editar suas propriedades.</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* SEÇÃO 2: CAMADAS (LAYERS) */}
                <div className="h-[300px] border-t bg-muted/20 flex flex-col overflow-hidden">
                    <div className="p-3 border-b bg-background flex items-center justify-between">
                        <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Painel de Camadas</Label>
                        <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded font-mono text-muted-foreground">{layers.length}</span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                        {layers.map((obj, i) => (
                            <div 
                                key={obj.data?.id || i}
                                className={`group flex items-center gap-2 p-2 rounded-md transition-all cursor-pointer border ${selectedObject === obj ? 'bg-primary/10 border-primary/20 text-primary' : 'bg-background hover:bg-muted font-normal border-transparent'}`}
                                onClick={() => {
                                    fabricCanvas?.setActiveObject(obj);
                                    fabricCanvas?.renderAll();
                                }}
                            >
                                <div className="flex gap-1 items-center">
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-6 w-6 opacity-40 group-hover:opacity-100" 
                                        onClick={(e) => { e.stopPropagation(); toggleLayerVisibility(obj); }}
                                    >
                                        {obj.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                                    </Button>
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-6 w-6 opacity-40 group-hover:opacity-100" 
                                        onClick={(e) => { e.stopPropagation(); toggleLayerLock(obj); }}
                                    >
                                        {obj.selectable ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                                    </Button>
                                </div>
                                <div className="flex-1 min-w-0 flex items-center gap-2">
                                    <div className="w-5 h-5 flex items-center justify-center bg-muted/50 rounded text-[9px]">
                                        {obj.type === 'textbox' ? <Type className="h-2.5 w-2.5" /> : 
                                         obj.type === 'fabricImage' ? <ImageIcon className="h-2.5 w-2.5" /> : 
                                         <Square className="h-2.5 w-2.5" />}
                                    </div>
                                    <span className="text-[11px] truncate font-medium">
                                        {obj.data?.id || `${obj.type} ${layers.length - i}`}
                                    </span>
                                </div>
                                <div className="hidden group-hover:flex items-center gap-0.5 animate-in fade-in transition-all">
                                    <Button size="icon" variant="ghost" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); moveLayer(obj, 'up'); }}>
                                        <ChevronUp className="h-3 w-3" />
                                    </Button>
                                    <Button size="icon" variant="ghost" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); moveLayer(obj, 'down'); }}>
                                        <ChevronDown className="h-3 w-3" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PDFTemplateDesigner;
