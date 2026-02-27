import { useEffect, useRef, useState } from "react";
import { Circle, Canvas as FabricCanvas, Group as FabricGroup, FabricImage, FabricText, Line, Point, Rect, Textbox, loadSVGFromURL, util } from "fabric";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Slider } from "@/core/ui/library/slider";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Separator } from "@/core/ui/library/separator";
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { 
  AlignVerticalJustifyEnd as AlignBottom, AlignLeft, AlignRight, AlignVerticalJustifyStart as AlignTop, ArrowLeft, Bold, AlignCenter as CenterHorizontal, 
  AlignJustify as CenterVertical, ChevronDown, ChevronRight, ChevronUp, Circle as CircleIcon, Copy, 
  Eye, EyeOff, FileText, 
  FileUp, Files, Folder, FolderCheck, FolderPlus, GripVertical, Group, Hand,
  ImageIcon,
  Italic,
  Layers, Link2, Link2Off, Lock, Maximize, Minus, MoreVertical,
  MousePointer, Move, Plus, Save, Settings2, Square, Star,
  Table as TableIcon, Trash2, Type, Ungroup, Unlock, X,
  ZoomIn, ZoomOut
} from "lucide-react";
import { DragDropContext, Draggable, DropResult, Droppable } from "@hello-pangea/dnd";
import baraoMadeirasLogo from '@/assets/barao-madeiras-logo.jpg';
import baraoMoveisLogo from '@/assets/barao-moveis-logo.png';
import baraoHubLogo from '@/assets/barao-hub-logo.png';
import { 
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/core/ui/library/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/core/ui/library/select";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import type { PDFElement, PDFPage, PDFTemplate } from "../utils/PDFRendererEngine";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { generatePDFFromTemplate } from "../utils/PDFRendererEngine";
import * as pdfjs from 'pdfjs-dist';
import { PDFVectorParser } from '../utils/PDFVectorParser';

// Configuração do Worker do PDF.js
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

import { Switch } from "@/core/ui/library/switch";
import { PlusCircle, RefreshCw, Trash } from "lucide-react";
import { DEFAULT_WOOD_ORDER_TEMPLATE } from "../../../../modules/comercial/vendas/nicho/madereira/components/WoodDefaultTemplates";

// Constants
const A4_MM_WIDTH = 210;
const A4_MM_HEIGHT = 297;
const SCALE_FACTOR = 4; // 1mm = 4px on screen
const MM_TO_PT = 2.83465; // 1mm = 2.83pt

const ptToPx = (pt: number) => pt * (1 / MM_TO_PT) * SCALE_FACTOR;
const pxToPt = (px: number) => (px / SCALE_FACTOR) * MM_TO_PT;

const toHex = (color: string | unknown) => {
    if (!color || typeof color !== 'string') return '#000000';
    if (color.startsWith('#')) return color;
    if (color.startsWith('rgb')) {
        const parts = color.match(/\d+/g);
        if (parts && parts.length >= 3) {
            const r = parseInt(parts[0]).toString(16).padStart(2, '0');
            const g = parseInt(parts[1]).toString(16).padStart(2, '0');
            const b = parseInt(parts[2]).toString(16).padStart(2, '0');
            return `#${r}${g}${b}`;
        }
    }
    return '#000000';
};

const AVAILABLE_VARIABLES = [
    { label: "Nome do Cliente", value: "{{customer.name}}" },
    { label: "Documento Cliente", value: "{{customer.document}}" },
    { label: "Telefone Cliente", value: "{{customer.phone}}" },
    { label: "Endereço Cliente", value: "{{customer.address}}" },
    { label: "Número Orçamento", value: "{{number}}" },
    { label: "Data Criação", value: "{{created_at}}" },
    { label: "Válido Até", value: "{{valid_until}}" },
    { label: "Total", value: "{{total}}" },
    { label: "Volume Total", value: "{{total_volume}}" },
    { label: "Volume Total (Formatado)", value: "{{total_volume_formatted}}" },
    { label: "Condições Pagamento", value: "{{payment_terms}}" },
    { label: "Observações", value: "{{notes}}" },
    { label: "Tabela de Itens", value: "{{items_table}}" },
];

const LayerItem = ({ obj, depth, selectedObject, fabricCanvas, onRefresh, expandedFolders, toggleFolder }: { 
    obj: unknown, 
    depth: number, 
    selectedObject: unknown, 
    fabricCanvas: FabricCanvas, 
    onRefresh: () => void,
    expandedFolders: Set<string>,
    toggleFolder: (id: string) => void
}) => {
    const isSelected = selectedObject === obj;
    const isFolder = obj instanceof FabricGroup;
    const isExpanded = expandedFolders.has(obj.data?.id);
    const id = obj.data?.id || `layer-${Math.random()}`;
    const typeIcon = obj.data?.type === 'text' ? <Type className="h-3 w-3" /> : 
                    (obj.data?.type === 'image' ? <ImageIcon className="h-3 w-3" /> : 
                    (isFolder ? <Folder className="h-3 w-3" /> : <Square className="h-3 w-3" />));

    return (
        <Draggable draggableId={id} index={obj.layerIndex || 0}>
            {(provided, snapshot) => (
                <div 
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    className={`flex flex-col ${snapshot.isDragging ? 'z-50' : ''}`}
                >
                    <div 
                        onClick={() => { fabricCanvas.setActiveObject(obj); fabricCanvas.requestRenderAll(); }} 
                        className={`flex items-center gap-2 p-1.5 rounded-md cursor-pointer transition-all group border ${isSelected ? 'bg-zinc-800 border-zinc-700 shadow-inner' : 'hover:bg-zinc-800/40 border-transparent'} ${snapshot.isDragging ? 'bg-zinc-800 border-emerald-500/50 shadow-2xl' : ''}`}
                        style={{ marginLeft: `${depth * 12}px` }}
                    >
                        <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing text-zinc-700 hover:text-zinc-500">
                            <GripVertical className="h-3 w-3" />
                        </div>

                        {isFolder && (
                            <div onClick={(e) => { e.stopPropagation(); toggleFolder(id); }} className="w-3 flex justify-center text-zinc-600 hover:text-zinc-300">
                                {isExpanded ? <ChevronDown className="h-2.5 w-2.5" /> : <ChevronRight className="h-2.5 w-2.5" />}
                            </div>
                        )}
                        
                        <div onClick={(e) => { e.stopPropagation(); obj.set('visible', !obj.visible); fabricCanvas.renderAll(); onRefresh(); }} className={`w-4 flex justify-center ${obj.visible ? 'text-zinc-500' : 'text-zinc-800'}`}>
                            {obj.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        </div>

                        <div className={`w-5 h-5 bg-zinc-950 flex items-center justify-center rounded border border-white/5 text-zinc-600 bg-center bg-cover bg-no-repeat overflow-hidden relative ${isSelected ? 'border-emerald-500/30' : ''}`}>
                            {typeIcon}
                            {obj.data?.type === 'image' && obj.data.src && <img src={obj.data.src} className="absolute inset-0 w-full h-full object-cover opacity-50 transition-opacity group-hover:opacity-80" />}
                        </div>

                        <div className="flex-1 overflow-hidden">
                            <p className={`text-[10px] font-medium truncate ${isSelected ? 'text-zinc-100' : 'text-zinc-500'}`}>
                                {obj.data?.name || obj.data?.type || obj.type}
                                {obj.text && <span className="text-zinc-700 ml-1 italic">"{obj.text.substring(0,8)}..."</span>}
                            </p>
                        </div>

                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                className={`h-5 w-5 ${!obj.selectable ? 'text-emerald-500' : 'text-zinc-700'}`} 
                                onClick={(e) => { 
                                    e.stopPropagation(); 
                                    obj.set({
                                        selectable: !obj.selectable,
                                        evented: !obj.selectable,
                                        lockMovementX: !obj.selectable,
                                        lockMovementY: !obj.selectable,
                                        lockRotation: !obj.selectable,
                                        lockScalingX: !obj.selectable,
                                        lockScalingY: !obj.selectable
                                    });
                                    fabricCanvas.renderAll(); 
                                    onRefresh(); 
                                }}
                            >
                                {obj.selectable ? <Lock className="h-2.5 w-2.5 opacity-30" /> : <Lock className="h-2.5 w-2.5" />}
                            </Button>
                        </div>
                    </div>

                    {isFolder && isExpanded && (
                        <div className="flex flex-col border-l border-white/5 ml-3">
                            {obj.getObjects().map((child: unknown, idx: number) => (
                                <LayerItem 
                                    key={child.data?.id || `${id}-child-${idx}`} 
                                    obj={child} 
                                    depth={depth + 1} 
                                    selectedObject={selectedObject} 
                                    fabricCanvas={fabricCanvas} 
                                    onRefresh={onRefresh}
                                    expandedFolders={expandedFolders}
                                    toggleFolder={toggleFolder}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </Draggable>
    );
};

export const PDFTemplateDesigner = () => {
  const { id: templateId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const fabricCanvasRef = useRef<FabricCanvas | null>(null);
  const [selectedObject, setSelectedObject] = useState<unknown>(null);
  const [templateName, setTemplateName] = useState("Novo Template");
  const { data: userCompany, isLoading: isScopeLoading, isCompanyScopeReady: isScopeReady } = useCompanyScope();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'custom'>('a4');
  const [customWidth, setCustomWidth] = useState(210);
  const [customHeight, setCustomHeight] = useState(297);
  const [isTextExtractionEnabled, setIsTextExtractionEnabled] = useState(false);
  const [isImageImportEnabled, setIsImageImportEnabled] = useState(true);
  const [isSvgExtractionEnabled, setIsSvgExtractionEnabled] = useState(false); // NEW: SVG State

  const [pages, setPages] = useState<PDFPage[]>([
    { elements: [], pageSize: 'a4', orientation: 'portrait' }
  ]);
  const pagesRef = useRef<PDFPage[]>(pages);
  useEffect(() => { pagesRef.current = pages; }, [pages]);
  
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [pagesPanelOpen, setPagesPanelOpen] = useState(true);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const [activeColor, setActiveColor] = useState("#000000");
  const [layers, setLayers] = useState<unknown[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  
  const toggleFolder = (id: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const [zoomLevel, setZoomLevel] = useState(1.0);
  const [isPanning, setIsPanning] = useState(false);
  const [isHandMode, setIsHandMode] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const [activeSidebarTab, setActiveSidebarTab] = useState<'designer' | 'document' | 'properties' | 'layers'>('designer');
  const [isDragging, setIsDragging] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isAspectLocked, setIsAspectLocked] = useState(true);

  // Optimized Layer Update (Debounced)
  const layerUpdateTimeout = useRef<NodeJS.Timeout | null>(null);
  const updateLayerList = () => {
    if (layerUpdateTimeout.current) clearTimeout(layerUpdateTimeout.current);
    layerUpdateTimeout.current = setTimeout(() => {
        if (!fabricCanvasRef.current) return;
        const objs = fabricCanvasRef.current.getObjects()
            .filter(o => (o as unknown).data?.type !== 'system-paper-bg')
            .reverse();
        setLayers(objs);
    }, 50);
  };
  
  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const sourceIndex = result.source.index;
    const destIndex = result.destination.index;
    if (sourceIndex === destIndex) return;

    const newLayers = [...layers];
    const [movedLayer] = newLayers.splice(sourceIndex, 1);
    newLayers.splice(destIndex, 0, movedLayer);

    // Sync Fabric Canvas stack order
    // Fabric index 0 is background
    // layers index 0 is top (last in fabric objects)
    const fabricDestIndex = newLayers.length - destIndex;
    canvas.moveObjectTo(movedLayer, fabricDestIndex);
    
    setLayers(newLayers);
    canvas.requestRenderAll();
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        const isEditingText = document.activeElement?.tagName === 'INPUT' || 
                             document.activeElement?.tagName === 'TEXTAREA' ||
                             (fabricCanvasRef.current?.getActiveObject() as unknown)?.isEditing;
        
        if (isEditingText) return;

        // Command Modifications
        if (e.ctrlKey || e.metaKey) {
            switch (e.key.toLowerCase()) {
                case 'd': e.preventDefault(); duplicateSelected(); break;
                case 'g': e.preventDefault(); groupObjects(); break;
                case 'a': e.preventDefault(); fabricCanvasRef.current?.setActiveObject(new FabricGroup(fabricCanvasRef.current.getObjects())); break;
            }
        } else {
            // Singular Shortcuts
            switch (e.key) {
                case 'Delete':
                case 'Backspace': deleteSelected(); break;
                
                // Creation
                case 't': addText(); break;
                case 'r': addRect(); break;
                case 'o': addCircle(); break;
                case 'l': 
                    if (!fabricCanvasRef.current) break;
                    const pos = getPlacementPos();
                    const line = new Line([0, 0, 100, 0], { left: pos.left, top: pos.top, stroke: "#000000", strokeWidth: 2, data: { type: 'line', id: `line-${Date.now()}` } });
                    fabricCanvasRef.current.add(line); fabricCanvasRef.current.setActiveObject(line); fabricCanvasRef.current.renderAll();
                    break;
                
                // Nudge
                case 'ArrowUp': e.preventDefault(); nudgeObject('up', e.shiftKey); break;
                case 'ArrowDown': e.preventDefault(); nudgeObject('down', e.shiftKey); break;
                case 'ArrowLeft': e.preventDefault(); nudgeObject('left', e.shiftKey); break;
                case 'ArrowRight': e.preventDefault(); nudgeObject('right', e.shiftKey); break;

                // Tools
                case ' ': 
                    if (!isPanning && fabricCanvasRef.current) {
                        e.preventDefault();
                        setIsPanning(true);
                        fabricCanvasRef.current.defaultCursor = 'grab';
                        fabricCanvasRef.current.selection = false;
                        fabricCanvasRef.current.requestRenderAll();
                    }
                    break;
            }
        }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
        if (e.key === ' ' && fabricCanvasRef.current) {
            setIsPanning(false);
            fabricCanvasRef.current.defaultCursor = isHandMode ? 'grab' : 'default';
            fabricCanvasRef.current.selection = !isHandMode;
            fabricCanvasRef.current.renderAll();
        }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isPanning, isHandMode]);

  const handleBack = () => {
    const state = location.state as { returnPath?: string };
    if (state?.returnPath) navigate(state.returnPath);
    else navigate(-1);
  };

  const getDimensions = (orient: 'portrait' | 'landscape', size: 'a4' | 'letter' | 'custom', cw: number, ch: number) => {
    let baseW = cw;
    let baseH = ch;
    if (size === 'a4') { baseW = A4_MM_WIDTH; baseH = A4_MM_HEIGHT; }
    else if (size === 'letter') { baseW = 215.9; baseH = 279.4; }
    if (orient === 'landscape') { const temp = baseW; baseW = baseH; baseH = temp; }
    return { width: baseW * SCALE_FACTOR, height: baseH * SCALE_FACTOR, mmWidth: baseW, mmHeight: baseH };
  };

  const renderPaperBackground = (canvas: FabricCanvas, orient: string, size: string, cw: number, ch: number, bgImage?: string) => {
    return new Promise<void>((resolve) => {
        canvas.getObjects().forEach(obj => { if ((obj as unknown).data?.type === 'system-paper-bg' || (obj as unknown).data?.type === 'system-page-image') canvas.remove(obj); });
        const dims = getDimensions(orient as unknown, size as unknown, cw, ch);
        const paperBG = new Rect({
            left: 0, top: 0, width: dims.width, height: dims.height, fill: "#ffffff",
            selectable: false, evented: false, shadow: { color: 'rgba(0,0,0,0.3)', blur: 20, offsetX: 0, offsetY: 0 } as unknown,
            data: { type: 'system-paper-bg' }
        });
        canvas.add(paperBG);
        
        if (bgImage) {
            FabricImage.fromURL(bgImage).then(img => {
               img.set({
                  left: 0, top: 0, scaleX: dims.width / img.width!, scaleY: dims.height / img.height!,
                  selectable: false, evented: false, opacity: 1.0,
                  data: { type: 'system-page-image' }
               });
               canvas.add(img);
               canvas.sendObjectToBack(img);
               canvas.sendObjectToBack(paperBG);
               canvas.renderAll();
               resolve();
            }).catch(err => {
                console.error("Error loading background image:", err);
                resolve();
            });
        } else {
            canvas.sendObjectToBack(paperBG);
            canvas.renderAll();
            resolve();
        }
    });
  };
    
  const isExecutingRef = useRef(false);

  useEffect(() => {
    let canvasInstance: FabricCanvas | null = null;
    let timer: NodeJS.Timeout;

    const initCanvas = async () => {
        if (!canvasRef.current || !containerRef.current || isExecutingRef.current || isScopeLoading || !isScopeReady || !userCompany?.companyId) return;
        isExecutingRef.current = true;
        try {
            const containerWidth = containerRef.current.clientWidth;
            const containerHeight = containerRef.current.clientHeight;

            canvasInstance = new FabricCanvas(canvasRef.current, {
                width: containerWidth, height: containerHeight, backgroundColor: "#1a1a1a",
                preserveObjectStacking: true,
            });

            const dims = getDimensions(orientation, pageSize, customWidth, customHeight);
            canvasInstance.viewportTransform = [1, 0, 0, 1, (containerWidth - dims.width) / 2, (containerHeight - dims.height) / 2];
            await renderPaperBackground(canvasInstance, orientation, pageSize, customWidth, customHeight);

            setFabricCanvas(canvasInstance);
            fabricCanvasRef.current = canvasInstance;

            const refreshLayers = () => {
                if (!canvasInstance) return;
                setLayers([...canvasInstance.getObjects()].filter(o => (o as unknown).data?.type !== 'system-paper-bg').reverse());
            };

            canvasInstance.on('selection:created', (e) => setSelectedObject(e.selected?.[0]));
            canvasInstance.on('selection:updated', (e) => setSelectedObject(e.selected?.[0]));
            canvasInstance.on('selection:cleared', () => setSelectedObject(null));
            canvasInstance.on('object:modified', refreshLayers);
            canvasInstance.on('object:added', refreshLayers);
            canvasInstance.on('object:removed', refreshLayers);

            if (templateId && templateId !== 'new') await loadTemplate(templateId, canvasInstance);
            refreshLayers();

            const resizeObserver = new ResizeObserver(() => {
                if (canvasInstance && containerRef.current) {
                    const w = containerRef.current.clientWidth;
                    const h = containerRef.current.clientHeight;
                    canvasInstance.setDimensions({ width: w, height: h });
                    if (canvasInstance.getZoom() === 1) {
                         const d = getDimensions(orientation, pageSize, customWidth, customHeight);
                         canvasInstance.viewportTransform = [1, 0, 0, 1, (w - d.width) / 2, (h - d.height) / 2];
                    }
                    canvasInstance.requestRenderAll();
                }
            });
            resizeObserver.observe(containerRef.current);

            const handleWheel = (e: WheelEvent) => {
                if (e.ctrlKey) {
                    e.preventDefault();
                    let zoom = canvasInstance!.getZoom() * (0.999 ** e.deltaY);
                    zoom = Math.min(Math.max(0.1, zoom), 20);
                    canvasInstance!.zoomToPoint(new Point(e.offsetX, e.offsetY), zoom);
                    setZoomLevel(zoom);
                } else {
                    const vpt = canvasInstance!.viewportTransform;
                    if (vpt) {
                        if (e.shiftKey) vpt[4] -= e.deltaY;
                        else vpt[5] -= e.deltaY;
                        canvasInstance!.requestRenderAll();
                    }
                }
            };
            containerRef.current?.addEventListener('wheel', handleWheel, { passive: false });

            return () => {
                resizeObserver.disconnect();
                containerRef.current?.removeEventListener('wheel', handleWheel);
                canvasInstance?.dispose();
                if (fabricCanvasRef.current === canvasInstance) fabricCanvasRef.current = null;
            }
        } finally { isExecutingRef.current = false; }
    };

    timer = setTimeout(initCanvas, 150);

    return () => {
        clearTimeout(timer);
    };
  }, [templateId, isScopeLoading, isScopeReady, userCompany?.companyId]);

  useEffect(() => {
    if (!fabricCanvas || !containerRef.current) return;
    const currentPage = pages[currentPageIndex];
    renderPaperBackground(fabricCanvas, orientation, pageSize, customWidth, customHeight, currentPage?.bgImage).then(() => {
        if (zoomLevel === 1) {
            const d = getDimensions(orientation, pageSize, customWidth, customHeight);
            fabricCanvas.viewportTransform = [1, 0, 0, 1, (containerRef.current.clientWidth - d.width) / 2, (containerRef.current.clientHeight - d.height) / 2];
        }
        fabricCanvas.requestRenderAll();
    });
  }, [fabricCanvas, orientation, pageSize, customWidth, customHeight, pages[currentPageIndex]?.bgImage]);

  const loadElementsToCanvas = async (elements: PDFElement[], canvas: FabricCanvas, parent?: FabricGroup) => {
    const elementsToAdd: unknown[] = [];
    const imagePromises: Promise<void>[] = [];

    for (const el of elements) {
        const left = (el.x ?? 0) * SCALE_FACTOR;
        const top = (el.y ?? 0) * SCALE_FACTOR;
        const width = (el.width ?? (el.type === 'text' ? 150 : 20)) * SCALE_FACTOR;
        const height = (el.height ?? (el.type === 'text' ? 10 : 20)) * SCALE_FACTOR;

        let obj: unknown;
        if (el.type === 'text') {
            const fontFam = el.fontFamily?.includes('Times') ? 'serif' : (el.fontFamily || 'Helvetica');
            obj = new Textbox(el.content || '', {
                left, top, fontSize: ptToPx(el.fontSize || 12), fill: el.color || "#000000",
                fontFamily: fontFam, width,
                fontWeight: el.fontStyle?.includes('bold') ? 'bold' : 'normal',
                fontStyle: el.fontStyle?.includes('italic') ? 'italic' : 'normal',
                underline: !!el.fontStyle?.includes('underline'),
                textAlign: el.textAlign || 'left',
                data: { type: 'text', id: el.id, name: el.name }
            });
        } else if (el.type === 'rect') {
            obj = new Rect({ 
                left, top, width, height, 
                fill: el.color || "#cccccc", 
                stroke: el.stroke || "#000000", 
                strokeWidth: (el.strokeWidth || 0) * SCALE_FACTOR, 
                rx: ((el as unknown).borderRadius || 0) * SCALE_FACTOR,
                ry: ((el as unknown).borderRadius || 0) * SCALE_FACTOR,
                data: { type: 'rect', id: el.id, name: el.name } 
            });
        } else if (el.type === 'circle') {
            obj = new Circle({ left, top, radius: width/2, fill: el.color || "#cccccc", stroke: el.stroke || "#000000", strokeWidth: (el.strokeWidth || 0) * SCALE_FACTOR, data: { type: 'circle', id: el.id, name: el.name } });
        } else if (el.type === 'line') {
            obj = new Line([0, 0, width, height], { left, top, stroke: el.stroke || el.color || "#000000", strokeWidth: (el.strokeWidth || 1) * SCALE_FACTOR, data: { type: 'line', id: el.id, name: el.name } });
        } else if (el.type === 'image' && el.src) {
            let srcToLoad = el.src;
            // Handle placeholders for visual designer
            if (el.src.includes('{{logo_url}}')) {
                srcToLoad = baraoMadeirasLogo;
            }
            
            try {
                const img = await FabricImage.fromURL(srcToLoad);
                img.set({ left, top, scaleX: width / img.width!, scaleY: height / img.height!, data: { type: 'image', id: el.id, name: el.name, src: el.src } });
                obj = img;
            } catch (err) {
                console.error("Error loading image in designer:", srcToLoad, err);
                // Fallback placeholder
                obj = new Rect({ 
                    left, top, width, height, 
                    fill: "#f0f0f0", stroke: "#ff0000", strokeWidth: 1,
                    data: { type: 'image', id: el.id, name: el.name, src: el.src } 
                });
            }
        } else if (el.type === 'table') {
            obj = new Rect({ 
                left, top, width: (el.width || 180) * SCALE_FACTOR, height: 40 * SCALE_FACTOR, 
                fill: "rgba(34, 139, 34, 0.1)", stroke: "#228b22", strokeWidth: 2, strokeDashArray: [5, 5], 
                rx: ((el as unknown).borderRadius || 0) * SCALE_FACTOR,
                ry: ((el as unknown).borderRadius || 0) * SCALE_FACTOR,
                data: { type: 'table', id: el.id, name: el.name, cols: el.cols, showHeader: el.showHeader } 
            });
        } else if ((el.type === 'group' || el.type === 'folder') && el.objects) {
            // Nested Grouping
            const groupObjects: unknown[] = [];
            // We need a dummy canvas or similar to coordinate? 
            // Actually we can just load them then group them.
            // But for simplicity, we recursion here.
            
            // This requires a slightly more complex logic if we want to maintain absolute positioning.
            // For now, let's treat folders as simple organizational units if they are empty,
            // or full Fabric Groups if they have content.
        }

        if (obj) {
            obj.set({ 
                angle: el.angle || 0, 
                opacity: el.opacity ?? 1,
                selectable: !el.locked,
                visible: !el.hidden
            });
            if (parent) {
                // Adjust position relative to group? Fabric handles this differently.
                elementsToAdd.push(obj);
            } else {
                canvas.add(obj);
            }
        }
    }
  };

  const loadTemplate = async (id: string, canvas: FabricCanvas) => {
    try {
        const { data, error } = await supabase.from('mod_comercial_pdf_templates').select('content, name').eq('id', id).single();
        if (error) throw error;
        if (!data) return;

        setTemplateName(data.name);
        const content = data.content as unknown as PDFTemplate;
        
        // Handle Legacy & New structure
        const loadedPages: PDFPage[] = content.pages || [{
            elements: content.elements || [],
            pageSize: content.pageSize || 'a4',
            orientation: content.orientation || 'portrait',
            width: content.width,
            height: content.height
        }];

        setPages(loadedPages);
        const firstPage = loadedPages[0];
        setPageSize(firstPage.pageSize || 'a4');
        setOrientation(firstPage.orientation || 'portrait');
        if (firstPage.width) setCustomWidth(firstPage.width);
        if (firstPage.height) setCustomHeight(firstPage.height);

        renderPaperBackground(canvas, firstPage.orientation || 'portrait', firstPage.pageSize || 'a4', firstPage.width || 210, firstPage.height || 297, firstPage.bgImage);
        await loadElementsToCanvas(firstPage.elements, canvas);
    } catch (err) { console.error(err); }
  };

  const saveCurrentPageToState = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const elements = getElementsFromCanvas();
    setPages(prev => {
        const newPages = [...prev];
        newPages[currentPageIndex] = {
            ...newPages[currentPageIndex],
            elements,
            pageSize,
            orientation,
            width: pageSize === 'custom' ? customWidth : undefined,
            height: pageSize === 'custom' ? customHeight : undefined
        };
        return newPages;
    });
  };

  const switchPage = async (index: number) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    saveCurrentPageToState();
    
    // Use the Ref or the state if it's already updated. 
    // In timeouts/async, Ref is safer.
    const targetPage = pagesRef.current[index];
    if (!targetPage) {
        console.error("Page not found at index:", index);
        return;
    }

    setCurrentPageIndex(index);
    setPageSize(targetPage.pageSize || 'a4');
    setOrientation(targetPage.orientation || 'portrait');
    setCustomWidth(targetPage.width || 210);
    setCustomHeight(targetPage.height || 297);
    
    canvas.clear();
    await renderPaperBackground(canvas, targetPage.orientation || 'portrait', targetPage.pageSize || 'a4', targetPage.width || 210, targetPage.height || 297, targetPage.bgImage);
    await loadElementsToCanvas(targetPage.elements, canvas);
  };

  // --- Helper: Render Background Image ---
  const renderPageImage = async (page: unknown, viewport: unknown): Promise<string> => {
     const canvasEl = document.createElement('canvas');
     const context = canvasEl.getContext('2d');
     canvasEl.height = viewport.height;
     canvasEl.width = viewport.width;
     
     await page.render({ canvasContext: context!, viewport }).promise;
     // Force 1.0 quality (no compression) to ensure sharp "guide" image
     return canvasEl.toDataURL('image/jpeg', 1.0);
  };

  // --- Helper: Extract Text ---
  const extractPageText = async (page: unknown, pageIndex: number): Promise<PDFElement[]> => {
      console.log(`[SmartImport] Starting text extraction for page ${pageIndex}...`);
      const elements: PDFElement[] = [];
      
      try {
          const textContent = await page.getTextContent();
          console.log(`[SmartImport] Page ${pageIndex} found ${textContent.items.length} items`);
          
          // Debug styles
          // console.log("Styles:", textContent.styles);

          if (textContent.items.length === 0) {
              console.warn(`[SmartImport] Page ${pageIndex} returned NO text items.`);
              return [];
          }

          const rawViewport = page.getViewport({ scale: 1 });
          
          for (const item of textContent.items) {
               if ('str' in item && item.str.trim().length > 0) {
                   const tx = item.transform as number[]; 
                   // tx = [scaleX, skewY, skewX, scaleY, x, y]
                   
                   const [vx, vy] = rawViewport.convertToViewportPoint(tx[4], tx[5]);
                   const xMM = (vx / MM_TO_PT); 
                   
                   // Font Size Calculation (PDF Points)
                   // tx[0] is scaleX, tx[3] is scaleY. Usually equal.
                   const fontSizePt = Math.sqrt(tx[0] * tx[0] + tx[1] * tx[1]);
                   
                   // Font Family Resolution
                   let fontFamily = 'Helvetica';
                   let fontStyle: 'normal' | 'bold' | 'italic' | 'bolditalic' = 'normal';
                   
                   if (textContent.styles && item.fontName && textContent.styles[item.fontName]) {
                       const style = textContent.styles[item.fontName];
                       const rawName = style.fontFamily || '';
                       
                       // Attempt to normalize font name
                       // Common patterns: "ABCDE+Arial-BoldMT", "TimesNewRomanPSMT"
                       const cleanName = rawName.split('+').pop()?.split('-')[0] || rawName;
                       
                       if (cleanName.toLowerCase().includes('bold')) fontStyle = 'bold';
                       if (cleanName.toLowerCase().includes('italic') || cleanName.toLowerCase().includes('oblique')) fontStyle = fontStyle === 'bold' ? 'bolditalic' : 'italic';

                       // Map to Standard Web Fonts
                       if (cleanName.toLowerCase().includes('arial')) fontFamily = 'Arial';
                       else if (cleanName.toLowerCase().includes('times')) fontFamily = 'Times New Roman';
                       else if (cleanName.toLowerCase().includes('courier')) fontFamily = 'Courier New';
                       else if (cleanName.toLowerCase().includes('robot')) fontFamily = 'Roboto';
                       else if (cleanName.toLowerCase().includes('open') && cleanName.toLowerCase().includes('sans')) fontFamily = 'Open Sans';
                       else fontFamily = cleanName; // Fallback to extracted name
                   }

                   // Visual Y Adjustment: 
                   // PDF origin is baseline. Fabric is top-left.
                   // We shift Y up by approx font size to match visually.
                   const yCorrected = (vy - (fontSizePt * 0.8)) / MM_TO_PT; 
                   
                   elements.push({
                       id: `imported-text-${Date.now()}-${Math.random()}-${elements.length}`,
                       type: 'text',
                       content: item.str,
                       x: xMM,
                       y: yCorrected,
                       fontSize: fontSizePt, // Store as points
                       fontFamily: fontFamily, 
                       fontStyle: fontStyle,
                       color: '#000000', // TODO: Extract color from operator list (hard without opList parsing)
                       width: (item.width / MM_TO_PT) + 2, // slightly tighter padding
                       height: (item.height / MM_TO_PT)
                   });
               }
          }
          console.log(`[SmartImport] Page ${pageIndex}: extracted ${elements.length} elements.`);
      } catch (e) {
          console.error(`[SmartImport] Error extracting text from page ${pageIndex}:`, e);
      }
      return elements;
  };

  // --- Helper: Extract Vectors (SVG) ---
  // --- Helper: Extract Vectors (Custom Parser) ---
  const extractPageVectors = async (page: unknown, pageIndex: number): Promise<PDFElement[]> => {
      console.log(`[SmartImport] Starting VECTOR extraction for page ${pageIndex}...`);
      
      try {
          // 1. Get Operator List and Text Content (for styles)
          const [opList, textContent] = await Promise.all([
              page.getOperatorList(),
              page.getTextContent()
          ]);
          const viewport = page.getViewport({ scale: 1 });
          
          // 2. Initialize and Run Custom Parser
          // We pass height, page object (for images) and styles (for fonts)
          const parser = new PDFVectorParser(viewport.height, page, textContent.styles);
          
          // Note: (pdfjs as any).OPS provides the operator mapping
          const elements = parser.parse(opList, pageIndex, (pdfjs as unknown).OPS);

          console.log(`[SmartImport] Page ${pageIndex}: extracted ${elements.length} vector elements.`);
          return elements;
      } catch (error) {
          console.error("[SmartImport] Vector extraction failed:", error);
          toast({ 
              title: "Erro na Extração de Vetores", 
              description: "Não foi possível processar os elementos gráficos.", 
              variant: "destructive" 
          });
          return [];
      }
  };

  // --- Main Processor ---
  const processPDF = async (file: File, mode: 'new' | 'replace' = 'new') => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    
    console.log("[SmartImport] Main Process Started. File:", file.name, "Size:", file.size);
    toast({ title: "Importando PDF...", description: "Processando arquivo..." });
    
    const reader = new FileReader();
    reader.onload = async (f) => {
        try {
            console.log("[SmartImport] File Loaded. Reading buffer...");
            saveCurrentPageToState();
            const arrayBuffer = f.target?.result as ArrayBuffer;
            
            const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
            const pdf = await loadingTask.promise;
            console.log(`[SmartImport] PDF Parsed. Pages: ${pdf.numPages}`);
            
            const importedPages: PDFPage[] = [];
            
            for (let i = 1; i <= pdf.numPages; i++) {
                console.log(`[SmartImport] Processing Page ${i}...`);
                const page = await pdf.getPage(i);
                const viewport = page.getViewport({ scale: 2 });
                
                // 1. Image Import
                let bgImage: string | undefined = undefined;
                if (isImageImportEnabled) {
                    console.log(`[SmartImport] Image Import ENABLED. Rendering...`);
                    bgImage = await renderPageImage(page, viewport);
                } else {
                    console.log(`[SmartImport] Image Import DISABLED.`);
                }
                
                // 2. Text Extraction
                let pageElements: PDFElement[] = [];
                if (isTextExtractionEnabled) {
                    console.log(`[SmartImport] Text Extraction ENABLED. Extracting...`);
                    pageElements = await extractPageText(page, i);
                } else {
                    console.log(`[SmartImport] Text Extraction DISABLED.`);
                }

                // 3. Vector Extraction (SVG)
                if (isSvgExtractionEnabled) {
                     console.log(`[SmartImport] Vector Extraction ENABLED. Extracting...`);
                     const vectorElements = await extractPageVectors(page, i);
                     // Merge elements
                     pageElements = [...pageElements, ...vectorElements];
                } else {
                     console.log(`[SmartImport] Vector Extraction DISABLED.`);
                }

                importedPages.push({
                    elements: pageElements, 
                    pageSize: 'custom',
                    width: (viewport.width / 2) / MM_TO_PT,
                    height: (viewport.height / 2) / MM_TO_PT,
                    orientation: viewport.width > viewport.height ? 'landscape' : 'portrait',
                    bgImage
                });
            }

            if (importedPages.length > 0) {
                const baseIndex = pages.length;
                const replaceFirst = pages.length === 1 && pages[0].elements.length === 0 && !pages[0].bgImage;
                const targetIndex = replaceFirst ? 0 : baseIndex;

                setPages(prev => {
                    const next = mode === 'replace' ? [...prev] : [...prev];
                    if (mode === 'replace') {
                        next[currentPageIndex] = importedPages[0];
                        if (importedPages.length > 1) next.splice(currentPageIndex + 1, 0, ...importedPages.slice(1));
                    } else {
                         if (replaceFirst) return importedPages;
                         return [...prev, ...importedPages];
                    }
                    return next;
                });
                
                setTimeout(() => {
                    const finalIndex = mode === 'replace' ? currentPageIndex : targetIndex;
                    switchPage(finalIndex);
                    const msg = [];
                    if (isImageImportEnabled) msg.push("Imagens");
                    if (isTextExtractionEnabled) msg.push("Textos");
                    toast({ title: "Importado com Sucesso!", description: `${pdf.numPages} páginas (${msg.join(' + ')}).` });
                }, 300);
            }
        } catch (err) {
            console.error("[SmartImport] CRITICAL ERROR:", err);
            toast({ title: "Erro Fatal", description: "Falha na importação. Verifique o console.", variant: "destructive" });
        }
    };
    reader.readAsArrayBuffer(file);
  };

  const processImage = (file: File) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const reader = new FileReader();
    reader.onload = (f) => {
        const dataUrl = f.target?.result as string;
        if (file.type === 'image/svg+xml') {
            loadSVGFromURL(dataUrl).then(results => {
                const { objects, options } = results;
                const obj = util.groupSVGElements(objects as unknown, options as unknown);
                const pos = getPlacementPos();
                obj.set({ left: pos.left, top: pos.top, data: { type: 'image', id: `svg-${Date.now()}`, src: dataUrl } });
                canvas.add(obj); canvas.setActiveObject(obj); canvas.renderAll();
            });
        } else {
            FabricImage.fromURL(dataUrl).then(img => {
                const pos = getPlacementPos();
                if (img.width! > 200) img.scaleToWidth(200 * SCALE_FACTOR);
                img.set({ left: pos.left, top: pos.top, data: { type: 'image', id: `img-${Date.now()}`, src: dataUrl } });
                canvas.add(img); canvas.setActiveObject(img); canvas.renderAll();
            });
        }
    };
    reader.readAsDataURL(file);
  };

  const handleImportPDF = async (e: unknown) => {
    const file = e.target.files?.[0]; 
    if (file) {
        setPendingFile(file);
        setImportDialogOpen(true);
        e.target.value = '';
    }
  };

  const handleImageUpload = (e: unknown) => {
    const file = e.target.files?.[0]; 
    if (file) {
        processImage(file);
        e.target.value = '';
    }
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    // 1. Handle Files
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
        files.forEach(file => {
            if (file.type === 'application/pdf') {
                setPendingFile(file);
                setImportDialogOpen(true);
            }
            else if (file.type.startsWith('image/')) processImage(file);
        });
        return;
    }

    // 2. Handle Elements from Toolbar
    const elementType = e.dataTransfer.getData('application/pdf-designer-element');
    if (elementType) {
        const pointer = canvas.getScenePoint(e.nativeEvent);
        const dropPos = { left: pointer.x, top: pointer.y };
        
        switch (elementType) {
            case 'text':
                const text = new Textbox("Texto", { left: dropPos.left, top: dropPos.top, width: 200, fontSize: ptToPx(12), fill: activeColor, fontFamily: "Helvetica", data: { type: 'text', id: `text-${Date.now()}` } });
                canvas.add(text); canvas.setActiveObject(text);
                break;
            case 'rect':
                const rect = new Rect({ left: dropPos.left, top: dropPos.top, width: 100, height: 100, fill: "#cccccc", stroke: "#000000", strokeWidth: 1, data: { type: 'rect', id: `rect-${Date.now()}` } });
                canvas.add(rect); canvas.setActiveObject(rect);
                break;
            case 'circle':
                const circle = new Circle({ left: dropPos.left, top: dropPos.top, radius: 50, fill: "#cccccc", stroke: "#000000", strokeWidth: 1, data: { type: 'circle', id: `circle-${Date.now()}` } });
                canvas.add(circle); canvas.setActiveObject(circle);
                break;
            case 'line':
                const line = new Line([0, 0, 100, 0], { left: dropPos.left, top: dropPos.top, stroke: "#000000", strokeWidth: 2, data: { type: 'line', id: `line-${Date.now()}` } });
                canvas.add(line); canvas.setActiveObject(line);
                break;
            case 'table':
                const table = new Rect({ left: dropPos.left, top: dropPos.top, width: 180 * SCALE_FACTOR, height: 40 * SCALE_FACTOR, fill: "rgba(34, 139, 34, 0.1)", stroke: "#228b22", strokeWidth: 2, strokeDashArray: [5, 5], data: { type: 'table', id: `table-${Date.now()}` } });
                canvas.add(table); canvas.setActiveObject(table);
                break;
        }
        canvas.renderAll();
    }
  };

  const onDragStart = (e: React.DragEvent, type: string) => {
    e.dataTransfer.setData('application/pdf-designer-element', type);
    // Visual hint
    const dragIcon = document.createElement('div');
    dragIcon.style.padding = '8px';
    dragIcon.style.background = '#10b981';
    dragIcon.style.color = 'white';
    dragIcon.style.borderRadius = '4px';
    dragIcon.style.fontSize = '12px';
    dragIcon.innerText = `Solte para adicionar ${type}`;
    document.body.appendChild(dragIcon);
    e.dataTransfer.setDragImage(dragIcon, 10, 10);
    setTimeout(() => document.body.removeChild(dragIcon), 0);
  };

  const addPage = async () => {
    saveCurrentPageToState();
    const newPage: PDFPage = { elements: [], pageSize: 'a4', orientation: 'portrait' };
    setPages(prev => [...prev, newPage]);
    setCurrentPageIndex(pages.length);
    // Reset canvas for new page
    setPageSize('a4');
    setOrientation('portrait');
    const canvas = fabricCanvasRef.current;
    if (canvas) {
        canvas.clear();
        await renderPaperBackground(canvas, 'portrait', 'a4', 210, 297);
    }
  };

  const duplicatePage = (index: number) => {
    saveCurrentPageToState();
    const pageToCopy = pages[index];
    const newPage: PDFPage = JSON.parse(JSON.stringify(pageToCopy));
    setPages(prev => {
        const next = [...prev];
        next.splice(index + 1, 0, newPage);
        return next;
    });
    // We don't automatically switch to the duplicated page to avoid confusion, 
    // but the user can then click it.
  };

  const deletePage = async (index: number) => {
    if (pages.length <= 1) return;
    const nextPages = pages.filter((_, i) => i !== index);
    setPages(nextPages);
    if (currentPageIndex >= nextPages.length) {
        switchPage(nextPages.length - 1);
    } else if (currentPageIndex === index) {
        // Reload current index which now points to the "next" page
        const target = nextPages[Math.min(currentPageIndex, nextPages.length - 1)];
        setPageSize(target.pageSize || 'a4');
        setOrientation(target.orientation || 'portrait');
        const canvas = fabricCanvasRef.current;
        if (canvas) {
            canvas.clear();
            await renderPaperBackground(canvas, target.orientation || 'portrait', target.pageSize || 'a4', target.width || 210, target.height || 297, target.bgImage);
            loadElementsToCanvas(target.elements, canvas);
        }
    }
  };

  const getElementsFromCanvas = (objects?: unknown[]): PDFElement[] => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return [];
      
      const targetObjects = objects || canvas.getObjects().filter(obj => (obj as unknown).data?.type && (obj as unknown).data.type !== 'system-paper-bg');
      
      return targetObjects.map((obj: unknown) => {
          const el: PDFElement = {
              id: obj.data?.id || `el-${Date.now()}-${Math.random()}`,
              name: obj.data?.name || (obj.data?.type || obj.type),
              type: obj.data?.type || 'rect',
              x: (obj.left || 0) / SCALE_FACTOR,
              y: (obj.top || 0) / SCALE_FACTOR,
              width: (obj.getScaledWidth() || 0) / SCALE_FACTOR,
              height: (obj.getScaledHeight() || 0) / SCALE_FACTOR,
              color: (typeof obj.fill === 'string' ? obj.fill : undefined),
              angle: obj.angle,
              opacity: obj.opacity,
              stroke: (typeof obj.stroke === 'string' ? obj.stroke : undefined),
              strokeWidth: (obj.strokeWidth || 0) / SCALE_FACTOR,
              locked: !obj.selectable,
              hidden: !obj.visible
          };

          if (el.type === 'text' && obj instanceof Textbox) {
              el.content = obj.text;
              el.fontSize = pxToPt(obj.fontSize || 16);
              el.textAlign = obj.textAlign as unknown;
              el.fontFamily = obj.fontFamily;
              let style = 'normal';
              if (obj.fontWeight === 'bold' && obj.fontStyle === 'italic') style = 'bolditalic';
              else if (obj.fontWeight === 'bold') style = 'bold';
              else if (obj.fontStyle === 'italic') style = 'italic';
              el.fontStyle = (style + (obj.underline ? 'underline' : '')) as unknown;
          }
          
          if (el.type === 'image') el.src = obj.data?.src;
          if (el.type === 'path') el.pathData = obj.data?.pathData;

          // Recursive Grouping
          if ((el.type === 'group' || el.type === 'folder') && obj.getObjects) {
              el.objects = getElementsFromCanvas(obj.getObjects());
          }

          if ((el.type === 'group' || el.type === 'folder') && obj.getObjects) {
              el.objects = getElementsFromCanvas(obj.getObjects());
          }

          if (el.type === 'table') {
              el.cols = obj.data?.cols;
              el.showHeader = obj.data?.showHeader;
          }

          return el;
      });
  };

  const handleLivePreview = async () => {
      if (!fabricCanvasRef.current) return;
      
      const currentElements = getElementsFromCanvas();
      const updatedPages = [...pages];
      updatedPages[currentPageIndex] = { 
          ...updatedPages[currentPageIndex], 
          elements: currentElements, 
          pageSize, 
          orientation, 
          width: pageSize === 'custom' ? customWidth : undefined, 
          height: pageSize === 'custom' ? customHeight : undefined 
      };

      const templateData: PDFTemplate = { 
          name: templateName, 
          pages: updatedPages, 
          pageSize, orientation, unit: 'mm' 
      };

      const mockData = { customer: { name: "Cliente Teste", phone: "(11) 99999-9999" }, quote: { number: "2025-001", total: "R$ 1.500,00" }, items: [] };
      try {
          const pdfBytes = await generatePDFFromTemplate(templateData, mockData);
          const blob = new Blob([pdfBytes as unknown], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          setPreviewUrl(url);
          setPreviewDialogOpen(true);
      } catch (error) { console.error(error); }
  };

  const saveTemplate = async () => {
    if (!fabricCanvasRef.current || !userCompany?.companyId) return;
    
    const currentElements = getElementsFromCanvas();
    const updatedPages = [...pages];
    updatedPages[currentPageIndex] = { 
        ...updatedPages[currentPageIndex], 
        elements: currentElements, 
        pageSize, 
        orientation, 
        width: pageSize === 'custom' ? customWidth : undefined, 
        height: pageSize === 'custom' ? customHeight : undefined 
    };

    const templateData: PDFTemplate = { 
        name: templateName, 
        pages: updatedPages, 
        pageSize, orientation, unit: 'mm' 
    };
    
    const payload = { name: templateName, content: templateData as unknown, updated_at: new Date().toISOString() };
    
    if (templateId && templateId !== 'new') {
        const { error } = await supabase.from('mod_comercial_pdf_templates').update(payload).eq('id', templateId).eq('hub_company_id', userCompany.companyId);
        if (error) toast({ title: "Erro ao salvar", variant: "destructive" }); else toast({ title: "Salvo!" });
    } else {
        const { error } = await supabase.from('mod_comercial_pdf_templates').insert({ ...payload, hub_company_id: userCompany.companyId });
        if (error) toast({ title: "Erro ao criar", variant: "destructive" }); else { toast({ title: "Criado!" }); handleBack(); }
    }
  };

  const updateSelectedProperty = (property: string, value: unknown) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;
    
    if (property === 'fill') activeObject.set('fill', value);
    else if (property === 'fontSize') { 
        if (activeObject instanceof Textbox) {
            activeObject.set('fontSize', ptToPx(value));
            // When font size changes, update width/height if needed, but Textbox handles wrapping
        }
    }
    else if (property === 'left') activeObject.set('left', value * SCALE_FACTOR);
    else if (property === 'top') activeObject.set('top', value * SCALE_FACTOR);
    else if (property === 'width') {
        const newVal = value * SCALE_FACTOR;
        if (isAspectLocked && !(activeObject instanceof Textbox)) {
            const currentW = activeObject.getScaledWidth();
            const currentH = activeObject.getScaledHeight();
            const ratio = currentH / currentW;
            activeObject.set({ width: newVal, height: newVal * ratio, scaleX: 1, scaleY: 1 });
        } else {
            if (activeObject instanceof Textbox) activeObject.set('width', newVal);
            else activeObject.set({ width: newVal, scaleX: 1 });
        }
    }
    else if (property === 'height') {
        const newVal = value * SCALE_FACTOR;
        if (isAspectLocked && !(activeObject instanceof Textbox)) {
            const currentW = activeObject.getScaledWidth();
            const currentH = activeObject.getScaledHeight();
            const ratio = currentW / currentH;
            activeObject.set({ height: newVal, width: newVal * ratio, scaleX: 1, scaleY: 1 });
        } else {
            if (!(activeObject instanceof Textbox)) activeObject.set({ height: newVal, scaleY: 1 });
        }
    }
    else if (property === 'angle') activeObject.set('angle', value);
    else if (property === 'opacity') activeObject.set('opacity', value);
    else if (property === 'fontWeight') activeObject.set('fontWeight', value);
    else if (property === 'fontStyle') activeObject.set('fontStyle', value);
    else if (property === 'fontFamily') activeObject.set('fontFamily', value);
    else if (property === 'stroke') activeObject.set('stroke', value);
    else if (property === 'strokeWidth') activeObject.set('strokeWidth', value * SCALE_FACTOR);
    else if (property === 'underline') (activeObject as unknown).set('underline', value);
    
    activeObject.setCoords(); 
    canvas.renderAll();
    updateLayerList();
  };

  const updateSelectedData = (key: string, value: unknown) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;

    // Initialize data if needed
    if (!activeObject.data) activeObject.data = {};
    
    // Update data
    activeObject.data = { ...activeObject.data, [key]: value };
    
    // Force re-render/update
    forceUpdate({});
  };

  // Force update helper
  const [, forceUpdate] = useState({});
  const [columnsDialogOpen, setColumnsDialogOpen] = useState(false);
  const [editingColumns, setEditingColumns] = useState<unknown[]>([]);

  const handleEditColumns = () => {
    const canvas = fabricCanvasRef.current;
    const activeObject = canvas?.getActiveObject();
    if (!activeObject || (activeObject as unknown).data?.type !== 'table') return;

    setEditingColumns((activeObject as unknown).data?.cols || [{ label: "Col 1", width: 50 }]);
    setColumnsDialogOpen(true);
  };

  const saveColumns = () => {
    updateSelectedData('cols', editingColumns);
    setColumnsDialogOpen(false);
  };

  const bringToFront = () => {
    const canvas = fabricCanvasRef.current;
    if (canvas) {
        const obj = canvas.getActiveObject();
        if (obj) { canvas.bringObjectToFront(obj); canvas.renderAll(); }
    }
  };

  const sendToBack = () => {
    const canvas = fabricCanvasRef.current;
    if (canvas) {
        const obj = canvas.getActiveObject();
        if (obj) { 
            canvas.sendObjectToBack(obj);
            const bg = canvas.getObjects().find(o => (o as unknown).data?.type === 'system-paper-bg');
            if (bg) canvas.sendObjectToBack(bg);
            canvas.renderAll(); 
        }
    }
  };

  const bringForward = () => {
    const canvas = fabricCanvasRef.current;
    if (canvas) {
        const obj = canvas.getActiveObject();
        if (obj) { canvas.bringObjectForward(obj); canvas.renderAll(); }
    }
  };

  const sendBackward = () => {
    const canvas = fabricCanvasRef.current;
    if (canvas) {
        const obj = canvas.getActiveObject();
        if (obj) { canvas.sendObjectBackwards(obj); canvas.renderAll(); }
    }
  };

  const alignObject = (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const obj = canvas.getActiveObject();
    if (!obj) return;
    const dims = getDimensions(orientation, pageSize, customWidth, customHeight);
    
    if (alignment === 'left') obj.set('left', 0);
    else if (alignment === 'center') obj.set('left', (dims.width - obj.getScaledWidth()) / 2);
    else if (alignment === 'right') obj.set('left', dims.width - obj.getScaledWidth());
    else if (alignment === 'top') obj.set('top', 0);
    else if (alignment === 'middle') obj.set('top', (dims.height - obj.getScaledHeight()) / 2);
    else if (alignment === 'bottom') obj.set('top', dims.height - obj.getScaledHeight());
    
    obj.setCoords(); 
    canvas.renderAll();
    updateLayerList();
  };

  const deleteSelected = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObjects = canvas.getActiveObjects();
    if (activeObjects.length > 0) {
        activeObjects.forEach(obj => canvas.remove(obj));
        canvas.discardActiveObject();
        canvas.renderAll();
        updateLayerList();
        toast({ title: "Objeto excluído", description: `${activeObjects.length} item(s) removido(s).` });
    }
  };

  const duplicateSelected = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;

    activeObject.clone().then((cloned: unknown) => {
        canvas.discardActiveObject();
        cloned.set({
            left: cloned.left + 10,
            top: cloned.top + 10,
            evented: true,
        });
        if (cloned.type === 'activeSelection') {
            cloned.canvas = canvas;
            cloned.forEachObject((obj: unknown) => canvas.add(obj));
            cloned.setCoords();
        } else {
            canvas.add(cloned);
        }
        canvas.setActiveObject(cloned);
        canvas.requestRenderAll();
        updateLayerList();
    });
  };

  const nudgeObject = (dir: 'up' | 'down' | 'left' | 'right', shiftKey: boolean) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;

    const amt = shiftKey ? 10 : 1;
    if (dir === 'up') activeObject.set('top', activeObject.top! - amt);
    else if (dir === 'down') activeObject.set('top', activeObject.top! + amt);
    else if (dir === 'left') activeObject.set('left', activeObject.left! - amt);
    else if (dir === 'right') activeObject.set('left', activeObject.left! + amt);

    activeObject.setCoords();
    canvas.requestRenderAll();
    // No need to update layer list for position changes unless thumbnails are used
  };

  const groupObjects = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeSelection = canvas.getActiveObject();
    if (!activeSelection || !(activeSelection as unknown).getObjects) {
        toast({ title: "Selecione múltiplos objetos", description: "Use Shift + Click para selecionar vários." });
        return;
    }
    
    const objects = (activeSelection as unknown).getObjects();
    canvas.discardActiveObject();
    objects.forEach((obj: unknown) => canvas.remove(obj));
    
    const group = new FabricGroup(objects);
    (group as unknown).data = { type: 'folder', id: `folder-${Date.now()}`, name: 'Nova Pasta' };
    
    canvas.add(group);
    canvas.setActiveObject(group);
    canvas.renderAll();
    setLayers([...canvas.getObjects()].filter(o => (o as unknown).data?.type !== 'system-paper-bg').reverse());
  };

  const ungroupObjects = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObject = canvas.getActiveObject();
    if (!activeObject || !(activeObject instanceof FabricGroup)) return;
    
    const objects = activeObject.getObjects();
    canvas.remove(activeObject);
    objects.forEach((obj: unknown) => {
        // Calculate absolute position before adding back to canvas
        const pos = util.transformPoint(new Point(obj.left, obj.top), activeObject.calcTransformMatrix());
        obj.set({ left: pos.x, top: pos.y });
        canvas.add(obj);
    });
    
    canvas.renderAll();
    setLayers([...canvas.getObjects()].filter(o => (o as unknown).data?.type !== 'system-paper-bg').reverse());
  };

  const toggleLock = (obj: unknown) => {
    obj.set({
        selectable: !obj.selectable,
        evented: !obj.selectable,
        lockMovementX: !obj.selectable,
        lockMovementY: !obj.selectable,
        lockRotation: !obj.selectable,
        lockScalingX: !obj.selectable,
        lockScalingY: !obj.selectable
    });
    fabricCanvasRef.current?.renderAll();
    setLayers([...fabricCanvasRef.current!.getObjects()].filter(o => (o as unknown).data?.type !== 'system-paper-bg').reverse());
  };

  const getPlacementPos = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return { left: 100, top: 100 };
    const offset = canvas.getObjects().length * 20;
    return { left: 100 + (offset % 200), top: 100 + (offset % 200) };
  };

  const addText = (content: string = "Texto") => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const pos = getPlacementPos();
    const text = new Textbox(content, { left: pos.left, top: pos.top, width: 200, fontSize: ptToPx(12), fill: activeColor, fontFamily: "Helvetica", data: { type: 'text', id: `text-${Date.now()}` } });
    canvas.add(text); canvas.setActiveObject(text); canvas.renderAll();
  };

  const addVariable = (variable: string) => {
    addText(variable);
  };

  const addRect = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const pos = getPlacementPos();
    const rect = new Rect({ left: pos.left, top: pos.top, width: 100, height: 100, fill: "#cccccc", stroke: "#000000", strokeWidth: 1, data: { type: 'rect', id: `rect-${Date.now()}` } });
    canvas.add(rect); canvas.setActiveObject(rect); canvas.renderAll();
  };

  const addCircle = () => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;
      const pos = getPlacementPos();
      const circle = new Circle({ left: pos.left, top: pos.top, radius: 50, fill: "#cccccc", stroke: "#000000", strokeWidth: 1, data: { type: 'circle', id: `circle-${Date.now()}` } });
      canvas.add(circle); canvas.setActiveObject(circle); canvas.renderAll();
  };

  const addCompanyLogo = () => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;
      let logoSrc = baraoHubLogo;
      if (userCompany?.companyCode === 'MADEREIRA') logoSrc = baraoMadeirasLogo;
      else if (userCompany?.companyCode === 'MOVEIS') logoSrc = baraoMoveisLogo;
      FabricImage.fromURL(logoSrc).then(img => {
          const pos = getPlacementPos();
          img.scaleToWidth(40 * SCALE_FACTOR);
          img.set({ left: pos.left, top: pos.top, data: { type: 'image', id: `logo-${Date.now()}`, src: logoSrc } });
          canvas.add(img); canvas.setActiveObject(img); canvas.renderAll();
      });
  };

  const syncFromRecommended = async () => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;

      // Force Wood template for this synchronization task
      const recommendedTemplate = DEFAULT_WOOD_ORDER_TEMPLATE;

      if (!recommendedTemplate) {
          toast({
              title: "Aviso",
              description: "Nenhum template recomendado encontrado para esta unidade.",
              variant: "destructive"
          });
          return;
      }

      // Confirm with user
      if (!confirm("Isso irá substituir todos os elementos atuais pelo design recomendado. Continuar?")) return;

      canvas.clear();
      // Restore background
      const currentPage = pages[currentPageIndex];
      await renderPaperBackground(canvas, orientation, pageSize, customWidth, customHeight, currentPage?.bgImage);
      
      // Load recommended elements
      await loadElementsToCanvas(recommendedTemplate.elements || [], canvas);
      
      canvas.renderAll();
      updateLayerList();
      
      toast({
          title: "Sincronizado",
          description: "Design recomendado aplicado com sucesso! Clique em 'Salvar' para persistir.",
      });
  };


  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-zinc-950 text-foreground overflow-hidden animate-in fade-in duration-300 font-sans">
      <header className="h-14 border-b border-white/10 bg-zinc-900/50 backdrop-blur-xl flex items-center justify-between px-4 shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={handleBack} className="text-zinc-400 hover:text-white hover:bg-white/10"><ArrowLeft className="h-5 w-5" /></Button>
            <div className="flex flex-col">
                <input value={templateName} onChange={(e) => setTemplateName(e.target.value)} className="bg-transparent border-none text-sm font-semibold text-zinc-100 focus:ring-0 p-0" placeholder="Nome do Template" />
                <span className="text-[10px] text-zinc-500 font-mono">PDF DESIGNER PRO v2</span>
            </div>
        </div>
        <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={handleLivePreview} className="h-8 text-xs px-3 gap-2 text-zinc-300 hover:text-white"><Eye className="h-4 w-4" /> Pré-visualizar</Button>
            <Button size="sm" onClick={saveTemplate} className="h-8 gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium shadow-lg transition-all"><Save className="h-4 w-4" /> Salvar</Button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-[70px] border-r border-white/5 bg-zinc-900 flex flex-col items-center py-4 gap-4 z-10 shadow-xl">
             <div className="space-y-4 w-full px-2">
                <Button variant="ghost" className="w-full h-10 flex items-center justify-center text-zinc-400 hover:text-white" onClick={() => { fabricCanvas?.discardActiveObject(); fabricCanvas?.renderAll(); }} title="Selecionar"><MousePointer className="h-5 w-5" /></Button>
                
                <div className="h-[1px] bg-white/5 w-8 mx-auto" />
                
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button draggable onDragStart={(e) => onDragStart(e, 'text')} variant="ghost" className="w-full flex-col h-auto py-3 gap-1 text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10" onClick={() => addText()}><Type className="h-5 w-5" /><span className="text-[9px]">Texto</span></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="right" className="bg-zinc-900 border-white/10 text-white">
                        <DropdownMenuItem className="gap-2 focus:bg-emerald-500 focus:text-white" onClick={() => addText("Novo Texto")}><Type className="h-4 w-4" /> Texto Simples</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 focus:bg-emerald-500 focus:text-white" onClick={() => addText("Título Principal")}><Type className="h-4 w-4 font-bold" /> Título</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                            <Button draggable onDragStart={(e) => onDragStart(e, 'rect')} variant="ghost" className="w-full flex-col h-auto py-3 gap-1 text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10"><Square className="h-5 w-5" /><span className="text-[9px]">Formas</span></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="right" className="bg-zinc-900 border-white/10 text-white">
                        <DropdownMenuItem className="gap-2 focus:bg-emerald-500 focus:text-white" onClick={addRect}><Square className="h-4 w-4" /> Retângulo</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 focus:bg-emerald-500 focus:text-white" onClick={addCircle}><CircleIcon className="h-4 w-4" /> Círculo</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 focus:bg-emerald-500 focus:text-white" onClick={() => {
                            if (!fabricCanvas) return;
                            const pos = getPlacementPos();
                            const rect = new Rect({ left: pos.left, top: pos.top, width: 100, height: 60, rx: 10, ry: 10, fill: "#cccccc", stroke: "#000000", strokeWidth: 1, data: { type: 'rect', id: `rect-${Date.now()}` } });
                            fabricCanvas.add(rect); fabricCanvas.setActiveObject(rect); fabricCanvas.renderAll();
                        }}><Square className="h-4 w-4 rounded-sm" /> Retâng. Arredondado</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 focus:bg-emerald-500 focus:text-white" onClick={() => {
                            if (!fabricCanvas) return;
                            const pos = getPlacementPos();
                            const line = new Line([0, 0, 100, 0], { left: pos.left, top: pos.top, stroke: "#000000", strokeWidth: 2, data: { type: 'line', id: `line-${Date.now()}` } });
                            fabricCanvas.add(line); fabricCanvas.setActiveObject(line); fabricCanvas.renderAll();
                        }}><Minus className="h-4 w-4" /> Linha</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                <div className="h-[1px] bg-white/5 w-8 mx-auto" />

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="w-full flex-col h-auto py-3 gap-1 text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10"><ImageIcon className="h-5 w-5" /><span className="text-[9px]">Ativos</span></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="right" className="bg-zinc-900 border-white/10 text-white">
                        <DropdownMenuItem className="gap-2 focus:bg-emerald-500 focus:text-white" onClick={addCompanyLogo}><ImageIcon className="h-4 w-4 text-emerald-400" /> Logo Empresa</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 focus:bg-emerald-500 focus:text-white" onClick={() => fileInputRef.current?.click()}><ImageIcon className="h-4 w-4" /> Upload Imagem</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 focus:bg-emerald-500 focus:text-white" onClick={() => pdfInputRef.current?.click()}><FileUp className="h-4 w-4" /> Importar PDF</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                <Button draggable onDragStart={(e) => onDragStart(e, 'table')} variant="ghost" className="w-full flex-col h-auto py-3 gap-1 text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10" onClick={() => addVariable("{{items_table}}")}><TableIcon className="h-5 w-5" /><span className="text-[9px]">Tabela</span></Button>
                
                 <input type="file" ref={fileInputRef} className="hidden" accept="image/*,.svg" onChange={handleImageUpload} />
                <input type="file" ref={pdfInputRef} className="hidden" accept="application/pdf" onChange={(e) => handleImportPDF(e)} />
             </div>
        </aside>

        <main 
            ref={containerRef} 
            className={`flex-1 bg-[#1a1a1a] relative overflow-hidden flex flex-col transition-colors duration-300 ${isDragging ? 'bg-emerald-500/10 ring-4 ring-inset ring-emerald-500/30' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
          {/* Top Contextual Toolbar (Photoshop Style) */}
          {selectedObject && (
            <div className="h-10 bg-zinc-900 border-b border-white/10 flex items-center px-4 gap-6 z-40 shrink-0 shadow-md animate-in slide-in-from-top-2 duration-200">
                <div className="flex items-center gap-2 border-r border-white/5 pr-4">
                    <Label className="text-[10px] text-zinc-500 font-mono uppercase">Pos</Label>
                    <div className="flex items-center gap-1">
                        <span className="text-[9px] text-zinc-600 font-bold uppercase">X</span>
                        <input type="number" value={Math.round(selectedObject.left / SCALE_FACTOR)} onChange={(e) => updateSelectedProperty('left', Number(e.target.value))} className="w-12 h-6 bg-zinc-950/50 border border-white/5 rounded text-[10px] text-white px-1 font-mono focus:ring-1 focus:ring-emerald-500/50 outline-none" />
                    </div>
                    <div className="flex items-center gap-1">
                        <span className="text-[9px] text-zinc-600 font-bold uppercase">Y</span>
                        <input type="number" value={Math.round(selectedObject.top / SCALE_FACTOR)} onChange={(e) => updateSelectedProperty('top', Number(e.target.value))} className="w-12 h-6 bg-zinc-950/50 border border-white/5 rounded text-[10px] text-white px-1 font-mono focus:ring-1 focus:ring-emerald-500/50 outline-none" />
                    </div>
                </div>

                <div className="flex items-center gap-2 border-r border-white/5 pr-4">
                    <Label className="text-[10px] text-zinc-500 font-mono uppercase">Tam</Label>
                    <div className="flex items-center gap-1">
                        <span className="text-[9px] text-zinc-600 font-bold uppercase">L</span>
                        <input type="number" value={Math.round(selectedObject.getScaledWidth() / SCALE_FACTOR)} onChange={(e) => updateSelectedProperty('width', Number(e.target.value))} className="w-12 h-6 bg-zinc-950/50 border border-white/5 rounded text-[10px] text-white px-1 font-mono focus:ring-1 focus:ring-emerald-500/50 outline-none" />
                    </div>
                    
                    <Button variant="ghost" size="icon" className={`h-6 w-6 p-0 transition-all ${isAspectLocked ? 'text-emerald-400 bg-emerald-500/10' : 'text-zinc-600'}`} onClick={() => setIsAspectLocked(!isAspectLocked)} title="Manter Proporção">
                        {isAspectLocked ? <Link2 className="h-3.5 w-3.5" /> : <Link2Off className="h-3.5 w-3.5" />}
                    </Button>

                    <div className="flex items-center gap-1">
                        <span className="text-[9px] text-zinc-600 font-bold uppercase">H</span>
                        <input type="number" value={Math.round(selectedObject.getScaledHeight() / SCALE_FACTOR)} onChange={(e) => updateSelectedProperty('height', Number(e.target.value))} className="w-12 h-6 bg-zinc-950/50 border border-white/5 rounded text-[10px] text-white px-1 font-mono focus:ring-1 focus:ring-emerald-500/50 outline-none" />
                    </div>
                </div>

                <div className="flex items-center gap-3 border-r border-white/5 pr-4">
                     <div className="flex items-center gap-2">
                        <Label className="text-[9px] text-zinc-500 uppercase font-mono">Cor</Label>
                        <div className="relative flex items-center group">
                            <div className="w-4 h-4 rounded-sm border border-white/20 shadow-inner group-hover:border-white/40 transition-all" style={{ backgroundColor: typeof selectedObject.fill === 'string' ? selectedObject.fill : 'transparent' }} />
                            <input type="color" value={typeof selectedObject.fill === 'string' ? toHex(selectedObject.fill) : '#000000'} onChange={(e) => updateSelectedProperty('fill', e.target.value)} className="w-4 h-4 opacity-0 absolute cursor-pointer" />
                        </div>
                    </div>
                    {!(selectedObject instanceof Textbox) && (
                        <div className="flex items-center gap-2 border-l border-white/5 pl-3">
                            <Label className="text-[9px] text-zinc-500 uppercase font-mono">Borda</Label>
                            <div className="relative flex items-center group">
                                <div className="w-4 h-4 rounded-sm border border-white/20 shadow-inner group-hover:border-white/40 transition-all" style={{ backgroundColor: typeof selectedObject.stroke === 'string' ? selectedObject.stroke : 'transparent' }} />
                                <input type="color" value={typeof selectedObject.stroke === 'string' ? toHex(selectedObject.stroke) : '#000000'} onChange={(e) => updateSelectedProperty('stroke', e.target.value)} className="w-4 h-4 opacity-0 absolute cursor-pointer" />
                            </div>
                        </div>
                    )}
                </div>

                {selectedObject instanceof Textbox && (
                    <div className="flex items-center gap-4 border-r border-white/5 pr-4">
                        <Select value={selectedObject.fontFamily} onValueChange={(v) => updateSelectedProperty('fontFamily', v)}>
                            <SelectTrigger className="h-6 w-28 bg-zinc-950/50 border border-white/5 text-[9px] text-zinc-300 focus:ring-0">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-zinc-900 border-white/10 text-white">
                                <SelectItem value="Helvetica" className="text-[10px]">Helvetica</SelectItem>
                                <SelectItem value="Times-Roman" className="text-[10px]">Times New Roman</SelectItem>
                                <SelectItem value="Courier" className="text-[10px]">Courier</SelectItem>
                            </SelectContent>
                        </Select>
                        <div className="flex items-center gap-1">
                            <input type="number" value={Math.round(pxToPt(selectedObject.fontSize!))} onChange={(e) => updateSelectedProperty('fontSize', Number(e.target.value))} className="w-10 h-6 bg-zinc-950/50 border border-white/5 rounded text-[10px] text-white px-1 font-mono outline-none" />
                            <span className="text-[8px] text-zinc-600 font-bold uppercase">pt</span>
                        </div>
                        <div className="flex items-center gap-1 bg-zinc-950/50 p-0.5 rounded border border-white/5">
                            <Button variant="ghost" size="icon" className={`h-5 w-5 ${selectedObject.fontWeight === 'bold' ? 'text-emerald-400 bg-white/5' : 'text-zinc-600'}`} onClick={() => updateSelectedProperty('fontWeight', selectedObject.fontWeight === 'bold' ? 'normal' : 'bold')}><Bold className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className={`h-5 w-5 ${selectedObject.fontStyle === 'italic' ? 'text-emerald-400 bg-white/5' : 'text-zinc-600'}`} onClick={() => updateSelectedProperty('fontStyle', selectedObject.fontStyle === 'italic' ? 'normal' : 'italic')}><Italic className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className={`h-5 w-5 ${(selectedObject as unknown).underline ? 'text-emerald-400 bg-white/5' : 'text-zinc-600'}`} onClick={() => updateSelectedProperty('underline', !(selectedObject as unknown).underline)}><Type className="h-3 w-3 underline" /></Button>
                        </div>
                    </div>
                )}

                <div className="flex-1 flex justify-end gap-2">
                    <div className="flex items-center bg-zinc-950/40 p-0.5 rounded border border-white/5">
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-zinc-500 hover:text-white" onClick={() => alignObject('center')} title="Centralizar Horizontal"><CenterHorizontal className="h-3 w-3" /></Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-zinc-500 hover:text-white" onClick={() => alignObject('middle')} title="Centralizar Vertical"><CenterVertical className="h-3 w-3" /></Button>
                    </div>
                    <Separator orientation="vertical" className="h-4 bg-white/10 mx-1 self-center" />
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-zinc-500 hover:text-red-400 hover:bg-red-500/10" onClick={deleteSelected} title="Excluir"><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
            </div>
          )}
            {isDragging && (
                <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center bg-emerald-500/5 backdrop-blur-[2px]">
                    <div className="bg-emerald-500 text-white px-6 py-3 rounded-full flex items-center gap-3 shadow-2xl animate-bounce">
                        <FileUp className="h-6 w-6" />
                        <span className="font-bold text-sm uppercase tracking-wider">Solte para Importar</span>
                    </div>
                </div>
            )}
            <div className="absolute inset-0 opacity-[0.1] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #3f3f46 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
            <canvas ref={canvasRef} className="block" />
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 p-1.5 bg-zinc-900/90 backdrop-blur-md border border-white/10 rounded-xl shadow-2xl">
                  <Button variant="ghost" size="icon" onClick={() => { const c = fabricCanvasRef.current; if(c) c.setZoom(c.getZoom() - 0.1); }} className="h-8 w-8 text-zinc-400 hover:text-white"><ZoomOut className="h-4 w-4" /></Button>
                  <span className="text-[10px] font-mono text-zinc-300 w-10 text-center">{Math.round(zoomLevel * 100)}%</span>
                  <Button variant="ghost" size="icon" onClick={() => { const c = fabricCanvasRef.current; if(c) c.setZoom(c.getZoom() + 0.1); }} className="h-8 w-8 text-zinc-400 hover:text-white"><ZoomIn className="h-4 w-4" /></Button>
                 <Separator orientation="vertical" className="h-4 bg-white/10" />
                 <Button variant={isHandMode ? "secondary" : "ghost"} size="icon" onClick={() => setIsHandMode(!isHandMode)} className="h-8 w-8"><Hand className="h-4 w-4" /></Button>
            </div>

            <div className={`absolute bottom-0 left-0 right-0 bg-zinc-900/95 backdrop-blur-xl border-t border-white/10 transition-all duration-300 z-30 flex flex-col ${pagesPanelOpen ? 'h-[140px]' : 'h-8'}`}>
                <div className="flex items-center justify-between px-4 h-8 border-b border-white/5 cursor-pointer hover:bg-white/5 shrink-0" onClick={() => setPagesPanelOpen(!pagesPanelOpen)}>
                   <div className="flex items-center gap-2">
                       <Files className="h-3 w-3 text-zinc-500" />
                       <span className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Páginas ({pages.length})</span>
                   </div>
                   <Button variant="ghost" size="icon" className="h-6 w-6 text-zinc-500">
                       {pagesPanelOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                   </Button>
                </div>
                {pagesPanelOpen && (
                    <div className="flex-1 flex items-center p-3 gap-3 overflow-x-auto overflow-y-hidden thin-scrollbar">
                        {pages.map((p, i) => (
                            <div key={i} className="flex flex-col gap-1.5 shrink-0 group">
                                <div 
                                    onClick={() => switchPage(i)}
                                    className={`w-[60px] h-[84px] rounded border-2 transition-all relative overflow-hidden cursor-pointer ${currentPageIndex === i ? 'border-emerald-500 bg-white/10' : 'border-white/10 bg-zinc-800 hover:border-white/30'}`}
                                >
                                    <div className={`absolute inset-0 flex items-center justify-center transition-opacity ${currentPageIndex === i ? 'bg-white/10 opacity-100' : 'bg-black/20 opacity-0 group-hover:opacity-100'}`}>
                                        {p.bgImage ? (
                                            <img src={p.bgImage} className="w-full h-full object-cover opacity-50" />
                                        ) : (
                                            <Files className={`h-8 w-8 ${currentPageIndex === i ? 'text-emerald-500' : 'text-zinc-500'}`} />
                                        )}
                                    </div>
                                    <span className={`absolute bottom-1 right-1 text-[8px] font-mono ${currentPageIndex === i ? 'text-emerald-400' : 'text-zinc-600'}`}>{i + 1}</span>
                                    
                                    <div className="absolute top-1 right-1 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={(e) => { e.stopPropagation(); duplicatePage(i); }} className="bg-zinc-950/80 p-1 rounded hover:bg-emerald-600 text-white transition-colors" title="Duplicar"><Copy className="h-2 w-2" /></button>
                                        <button onClick={(e) => { e.stopPropagation(); deletePage(i); }} className="bg-zinc-950/80 p-1 rounded hover:bg-red-600 text-white transition-colors" title="Excluir"><Trash2 className="h-2 w-2" /></button>
                                    </div>
                                </div>
                                <span className={`text-[9px] text-center font-medium leading-none ${currentPageIndex === i ? 'text-emerald-400' : 'text-zinc-500'}`}>{p.pageSize.toUpperCase()}</span>
                            </div>
                        ))}
                        <Button 
                            variant="ghost" 
                            className="w-[60px] h-[84px] border-2 border-dashed border-white/5 flex flex-col items-center justify-center gap-1 text-zinc-600 hover:text-emerald-400 hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all shrink-0 rounded"
                            onClick={addPage}
                        >
                            <Plus className="h-4 w-4" />
                        </Button>
                    </div>
                )}
            </div>
        </main>

        {/* Columns Editor Dialog */}
         <Dialog open={columnsDialogOpen} onOpenChange={setColumnsDialogOpen}>
            <DialogContent className="max-w-md bg-zinc-900 border-white/10 text-white">
                <DialogHeader>
                    <DialogTitle>Editor de Colunas</DialogTitle>
                    <DialogDescription>Defina as colunas da tabela (largura em mm)</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                    {editingColumns.map((col, idx) => (
                        <div key={idx} className="flex gap-2 items-end">
                            <div className="flex-1 space-y-1">
                                <Label className="text-xs">Título</Label>
                                <Input value={col.label} onChange={(e) => {
                                    const newCols = [...editingColumns];
                                    newCols[idx] = { ...col, label: e.target.value };
                                    setEditingColumns(newCols);
                                }} className="bg-zinc-950 border-white/10" />
                            </div>
                            <div className="w-24 space-y-1">
                                <Label className="text-xs">Largura</Label>
                                <Input type="number" value={col.width} onChange={(e) => {
                                    const newCols = [...editingColumns];
                                    newCols[idx] = { ...col, width: Number(e.target.value) };
                                    setEditingColumns(newCols);
                                }} className="bg-zinc-950 border-white/10" />
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => {
                                const newCols = editingColumns.filter((_, i) => i !== idx);
                                setEditingColumns(newCols);
                            }} className="mb-0.5 text-zinc-500 hover:text-red-400"><Trash className="h-4 w-4" /></Button>
                        </div>
                    ))}
                    <Button variant="outline" onClick={() => setEditingColumns([...editingColumns, { label: "Nova", width: 30 }])} className="w-full border-dashed border-white/20 text-zinc-400 hover:text-white"><PlusCircle className="mr-2 h-4 w-4" /> Adicionar Coluna</Button>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                    <Button variant="ghost" onClick={() => setColumnsDialogOpen(false)}>Cancelar</Button>
                    <Button onClick={saveColumns} className="bg-emerald-600 hover:bg-emerald-700">Confirmar</Button>
                </div>
            </DialogContent>
        </Dialog>

        <aside className="w-[300px] border-l border-white/10 bg-zinc-900 flex flex-col z-10 shadow-2xl relative overflow-hidden">
            <div className="flex border-b border-white/5 bg-zinc-950/40 p-1 shrink-0">
                <button 
                  onClick={() => setActiveSidebarTab('designer')} 
                  className={`flex-1 py-1.5 text-[9px] font-bold uppercase tracking-widest transition-all rounded-md flex items-center justify-center gap-2 ${activeSidebarTab !== 'document' ? 'bg-zinc-800 text-emerald-400 shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                    <Layers className="h-3 w-3" /> Designer
                </button>
                <button 
                  onClick={() => setActiveSidebarTab('document')} 
                  className={`flex-1 py-1.5 text-[9px] font-bold uppercase tracking-widest transition-all rounded-md flex items-center justify-center gap-2 ${activeSidebarTab === 'document' ? 'bg-zinc-800 text-emerald-400 shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                    <FileText className="h-3 w-3" /> Documento
                </button>
            </div>

            {activeSidebarTab !== 'document' ? (
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                    {/* Adjustments Section - Top Half */}
                    <div className="h-1/2 flex flex-col min-h-0 border-b border-white/5 bg-zinc-900">
                        <div className="p-2 border-b border-white/5 flex items-center gap-2 bg-zinc-900/50 shrink-0">
                            <Label className="text-[9px] text-zinc-500 uppercase font-black tracking-widest flex items-center gap-2">
                                <Settings2 className="h-2.5 w-2.5" /> Ajustes
                            </Label>
                        </div>
                        <ScrollArea className="flex-1">
                            <div className="p-4 space-y-6">
                                {selectedObject ? (
                                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                        <section className="space-y-4">
                                            <Label className="text-[10px] uppercase text-zinc-500 font-extrabold flex items-center gap-2 underline underline-offset-4 decoration-emerald-500/30">Transformar</Label>
                                            <div className="grid grid-cols-2 gap-3 p-3 bg-zinc-950/30 rounded-xl border border-white/5 shadow-inner">
                                                {['left', 'top', 'width', 'height'].map(prop => (
                                                    <div key={prop} className="space-y-1">
                                                        <Label className="text-[9px] text-zinc-500 uppercase font-mono">{prop === 'left' ? 'X' : prop === 'top' ? 'Y' : prop === 'width' ? 'L' : 'H'} (mm)</Label>
                                                        <Input type="number" value={Math.round((prop === 'left' || prop === 'top' ? selectedObject[prop] : selectedObject.getScaledWidth()) / SCALE_FACTOR)} onChange={(e) => updateSelectedProperty(prop, Number(e.target.value))} className="h-8 bg-zinc-900 border-none text-xs text-white font-mono focus:ring-1 focus:ring-emerald-500/30" />
                                                    </div>
                                                ))}
                                                <div className="col-span-2 pt-2 space-y-2">
                                                    <div className="flex justify-between items-center"><Label className="text-[9px] text-zinc-500 uppercase font-mono tracking-wider">Rotação</Label></div>
                                                    <div className="flex items-center gap-3">
                                                        <Slider value={[selectedObject.angle]} onValueChange={([v]) => updateSelectedProperty('angle', v)} max={360} step={1} className="flex-1" />
                                                        <div className="flex items-center bg-zinc-900 border border-white/5 rounded px-1 group focus-within:border-emerald-500/50 transition-all">
                                                            <input type="number" value={Math.round(selectedObject.angle)} onChange={(e) => updateSelectedProperty('angle', Number(e.target.value))} className="w-8 h-6 bg-transparent border-none text-[10px] p-0 text-white font-mono text-right focus:ring-0" />
                                                            <span className="text-[8px] text-zinc-500 ml-0.5">°</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </section>
                                        <section className="space-y-4">
                                            <Label className="text-[10px] uppercase text-zinc-500 font-extrabold tracking-widest flex items-center justify-between underline underline-offset-4 decoration-emerald-500/30">Aparência <Settings2 className="h-3 w-3 opacity-30" /></Label>
                                            <div className="p-3 bg-zinc-950/30 rounded-xl border border-white/5 space-y-4 shadow-inner">
                                                <div className="space-y-2">
                                                    <Label className="text-[9px] text-zinc-500 uppercase font-mono tracking-wider">Opacidade</Label>
                                                    <div className="flex items-center gap-3">
                                                        <Slider value={[selectedObject.opacity * 100]} onValueChange={([v]) => updateSelectedProperty('opacity', v/100)} max={100} step={1} className="flex-1" />
                                                        <div className="flex items-center bg-zinc-900 border border-white/5 rounded px-1 focus-within:border-emerald-500/50 transition-all">
                                                            <input type="number" value={Math.round(selectedObject.opacity * 100)} onChange={(e) => updateSelectedProperty('opacity', Number(e.target.value)/100)} className="w-8 h-6 bg-transparent border-none text-[10px] p-0 text-white font-mono text-right focus:ring-0" />
                                                            <span className="text-[8px] text-zinc-500 ml-0.5">%</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between gap-4">
                                                    <Label className="text-[9px] text-zinc-500 uppercase font-mono tracking-wider">Preenchimento</Label>
                                                    <div className="flex items-center gap-2 bg-zinc-900 p-1.5 rounded-lg border border-white/5">
                                                        <div className="w-4 h-4 rounded-sm border border-white/20 shadow-inner" style={{ backgroundColor: typeof selectedObject.fill === 'string' ? selectedObject.fill : 'transparent' }} />
                                                        <input type="color" value={typeof selectedObject.fill === 'string' ? toHex(selectedObject.fill) : '#000000'} onChange={(e) => updateSelectedProperty('fill', e.target.value)} className="w-10 h-6 border-none bg-transparent p-0 cursor-pointer opacity-0 absolute" />
                                                        <span className="text-[10px] font-mono text-zinc-400 uppercase">{typeof selectedObject.fill === 'string' ? toHex(selectedObject.fill) : '---'}</span>
                                                    </div>
                                                </div>
                                                
                                                {!(selectedObject instanceof Textbox) && (
                                                    <div className="space-y-4 pt-2 border-t border-white/5">
                                                        <div className="space-y-2">
                                                            <Label className="text-[9px] text-zinc-500 uppercase font-mono tracking-wider">Borda (Espessura)</Label>
                                                            <div className="flex items-center gap-3">
                                                                <Slider value={[(selectedObject.strokeWidth || 0) / SCALE_FACTOR]} onValueChange={([v]) => updateSelectedProperty('strokeWidth', v)} max={10} step={0.1} className="flex-1" />
                                                                <div className="flex items-center bg-zinc-900 border border-white/5 rounded px-1 focus-within:border-emerald-500/50 transition-all">
                                                                    <input type="number" value={Math.round(((selectedObject.strokeWidth || 0) / SCALE_FACTOR) * 10) / 10} onChange={(e) => updateSelectedProperty('strokeWidth', Number(e.target.value))} className="w-8 h-6 bg-transparent border-none text-[10px] p-0 text-white font-mono text-right focus:ring-0" />
                                                                    <span className="text-[8px] text-zinc-500 ml-0.5">mm</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center justify-between gap-4">
                                                            <Label className="text-[9px] text-zinc-500 uppercase font-mono tracking-wider">Cor da Borda</Label>
                                                            <div className="flex items-center gap-2 bg-zinc-900 p-1.5 rounded-lg border border-white/5">
                                                                <div className="w-4 h-4 rounded-sm border border-white/20 shadow-inner" style={{ backgroundColor: typeof selectedObject.stroke === 'string' ? selectedObject.stroke : 'transparent' }} />
                                                                <input type="color" value={typeof selectedObject.stroke === 'string' ? toHex(selectedObject.stroke) : '#000000'} onChange={(e) => updateSelectedProperty('stroke', e.target.value)} className="w-10 h-6 border-none bg-transparent p-0 cursor-pointer opacity-0 absolute" />
                                                                <span className="text-[10px] font-mono text-zinc-400 uppercase">{typeof selectedObject.stroke === 'string' ? toHex(selectedObject.stroke) : '---'}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </section>

                                        {/* Table Properties */}
                                        {(selectedObject as unknown).data?.type === 'table' && (
                                            <section className="space-y-4">
                                                <Label className="text-[10px] uppercase text-zinc-500 font-extrabold tracking-widest flex items-center justify-between underline underline-offset-4 decoration-emerald-500/30">Tabela <TableIcon className="h-3 w-3 opacity-30" /></Label>
                                                <div className="p-3 bg-zinc-950/30 rounded-xl border border-white/5 space-y-4 shadow-inner">
                                                    <div className="flex items-center justify-between">
                                                        <Label className="text-[9px] text-zinc-500 uppercase font-mono tracking-wider">Mostrar Cabeçalho</Label>
                                                        <Switch 
                                                            checked={(selectedObject as unknown).data.showHeader !== false} 
                                                            onCheckedChange={(checked) => updateSelectedData('showHeader', checked)} 
                                                            className="data-[state=checked]:bg-emerald-500"
                                                        />
                                                    </div>
                                                    <Button variant="outline" size="sm" onClick={handleEditColumns} className="w-full text-xs h-8 border-white/10 bg-zinc-900 hover:bg-zinc-800 text-zinc-300">
                                                        <Settings2 className="mr-2 h-3.5 w-3.5" /> Editar Colunas
                                                    </Button>
                                                </div>
                                            </section>
                                        )}

                                        {selectedObject instanceof Textbox && (
                                            <section className="space-y-4">
                                                <Label className="text-[10px] uppercase text-zinc-500 font-extrabold tracking-widest underline underline-offset-4 decoration-emerald-500/30">Caractere</Label>
                                                <div className="p-3 bg-zinc-950/30 rounded-xl border border-white/5 space-y-4 shadow-inner">
                                                    <div className="space-y-1">
                                                        <Label className="text-[8px] text-zinc-600 uppercase font-mono tracking-tighter">Família da Fonte</Label>
                                                        <Select value={selectedObject.fontFamily} onValueChange={(v) => updateSelectedProperty('fontFamily', v)}>
                                                            <SelectTrigger className="h-8 bg-zinc-900 border-none text-[10px] text-zinc-100 focus:ring-0 font-medium font-mono">
                                                                <SelectValue placeholder="Fonte" />
                                                            </SelectTrigger>
                                                            <SelectContent className="bg-zinc-900 border-white/10 text-white font-mono">
                                                                <SelectItem value="Helvetica" className="text-[10px] font-sans">Helvetica (Padrão)</SelectItem>
                                                                <SelectItem value="Times-Roman" className="text-[10px] font-serif">Times Roman</SelectItem>
                                                                <SelectItem value="Courier" className="text-[10px] font-mono">Courier</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div className="space-y-1">
                                                            <Label className="text-[8px] text-zinc-600 uppercase font-mono tracking-tighter">Tamanho</Label>
                                                            <div className="flex items-center bg-zinc-900 border border-white/5 rounded h-8 px-2 focus-within:border-emerald-500/50 transition-all">
                                                                <Input type="number" value={Math.round(pxToPt(selectedObject.fontSize!))} onChange={(e) => updateSelectedProperty('fontSize', Number(e.target.value))} className="h-full bg-transparent border-none text-[10px] p-0 font-mono text-white focus:ring-0 shadow-none" />
                                                                <span className="text-[8px] text-zinc-600 ml-1 font-bold">pt</span>
                                                            </div>
                                                        </div>
                                                        <div className="space-y-1">
                                                            <Label className="text-[8px] text-zinc-600 uppercase font-mono tracking-tighter">Estilo</Label>
                                                            <div className="flex gap-1 bg-zinc-900 p-0.5 rounded-md h-8 items-center border border-white/5">
                                                                <Button variant={selectedObject.fontWeight === 'bold' ? 'secondary' : 'ghost'} size="icon" title="Negrito" className={`h-6 w-full ${selectedObject.fontWeight === 'bold' ? 'bg-zinc-700' : ''}`} onClick={() => updateSelectedProperty('fontWeight', selectedObject.fontWeight === 'bold' ? 'normal' : 'bold')}><Bold className="h-3 w-3" /></Button>
                                                                <Button variant={selectedObject.fontStyle === 'italic' ? 'secondary' : 'ghost'} size="icon" title="Itálico" className={`h-6 w-full ${selectedObject.fontStyle === 'italic' ? 'bg-zinc-700' : ''}`} onClick={() => updateSelectedProperty('fontStyle', selectedObject.fontStyle === 'italic' ? 'normal' : 'italic')}><Italic className="h-3 w-3" /></Button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-1 bg-zinc-900 p-1.5 rounded-lg border border-white/5">
                                                        <Button variant={selectedObject.textAlign === 'left' ? 'secondary' : 'ghost'} size="icon" className="h-7 w-full" onClick={() => updateSelectedProperty('textAlign', 'left')}><AlignLeft className="h-3 w-3" /></Button>
                                                        <Button variant={selectedObject.textAlign === 'center' ? 'secondary' : 'ghost'} size="icon" className="h-7 w-full" onClick={() => updateSelectedProperty('textAlign', 'center')}><CenterHorizontal className="h-3 w-3" /></Button>
                                                        <Button variant={selectedObject.textAlign === 'right' ? 'secondary' : 'ghost'} size="icon" className="h-7 w-full" onClick={() => updateSelectedProperty('textAlign', 'right')}><AlignRight className="h-3 w-3" /></Button>
                                                        <Button variant={(selectedObject as unknown).underline ? 'secondary' : 'ghost'} size="icon" title="Sublinhado" className="h-7 w-full" onClick={() => updateSelectedProperty('underline', !(selectedObject as unknown).underline)}><Type className="h-3 w-3 underline" /></Button>
                                                    </div>
                                                    
                                                     <div className="space-y-2 pt-2 border-t border-white/5">
                                                        <Label className="text-[8px] text-zinc-600 uppercase font-mono tracking-tighter">Inserir Variável</Label>
                                                        <Select onValueChange={(v) => {
                                                            const newText = (selectedObject as Textbox).text ? (selectedObject as Textbox).text + ' ' + v : v;
                                                            (selectedObject as Textbox).set('text', newText);
                                                            fabricCanvasRef.current?.renderAll();
                                                            forceUpdate({}); // Force UI refresh
                                                        }}>
                                                            <SelectTrigger className="h-7 bg-zinc-900 border-white/5 text-[10px] text-zinc-300">
                                                                <SelectValue placeholder="Escolher variável..." />
                                                            </SelectTrigger>
                                                            <SelectContent className="bg-zinc-900 border-white/10 text-white font-mono">
                                                                {AVAILABLE_VARIABLES.map((v, i) => (
                                                                    <SelectItem key={i} value={v.value} className="text-[10px]">{v.label}</SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                </div>
                                            </section>
                                        )}
                                        <section className="space-y-4 pb-8">
                                            <Label className="text-[10px] uppercase text-zinc-500 font-extrabold flex gap-2 items-center underline underline-offset-4 decoration-emerald-500/30">Organizar</Label>
                                            <div className="p-3 bg-zinc-950/30 rounded-xl border border-white/5 space-y-4 shadow-inner">
                                                <div className="grid grid-cols-4 gap-1">
                                                    <Button variant="ghost" size="icon" title="Trazer para frente" className="h-8" onClick={bringToFront}><ChevronUp className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="icon" title="Enviar para trás" className="h-8" onClick={sendToBack}><ChevronDown className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="icon" title="Recuar" className="h-8" onClick={sendBackward}><Minus className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="icon" title="Avançar" className="h-8" onClick={bringForward}><Plus className="h-4 w-4" /></Button>
                                                </div>
                                                <div className="grid grid-cols-3 gap-1 pt-2 border-t border-white/5">
                                                    <Button variant="ghost" size="icon" title="Alinhar Esquerda" className="h-8" onClick={() => alignObject('left')}><AlignLeft className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="icon" title="Alinhar Centro" className="h-8" onClick={() => alignObject('center')}><CenterHorizontal className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="icon" title="Alinhar Direita" className="h-8" onClick={() => alignObject('right')}><AlignRight className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="icon" title="Alinhar Topo" className="h-8" onClick={() => alignObject('top')}><AlignTop className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="icon" title="Alinhar Meio" className="h-8" onClick={() => alignObject('middle')}><CenterVertical className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="icon" title="Alinhar Base" className="h-8" onClick={() => alignObject('bottom')}><AlignBottom className="h-4 w-4" /></Button>
                                                </div>
                                            </div>
                                        </section>
                                    </div>
                                ) : (
                                    <div className="py-20 flex flex-col items-center opacity-10 blur-[1px]">
                                        <Move className="h-10 w-10 mb-4" />
                                        <p className="text-[10px] font-black uppercase tracking-widest text-center">Nenhum objeto<br/>selecionado</p>
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                    </div>

                    {/* Layers Section - Bottom Half */}
                    <div className="h-1/2 flex flex-col min-h-0 bg-zinc-950/20">
                        <div className="p-2 border-b border-white/5 flex items-center justify-between bg-zinc-900/50 shrink-0">
                            <Label className="text-[9px] text-zinc-500 uppercase font-black tracking-widest flex items-center gap-2">
                                <Layers className="h-2.5 w-2.5" /> Camadas
                            </Label>
                            <div className="flex items-center gap-1">
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-zinc-600 hover:text-emerald-400" onClick={groupObjects} title="Agrupar Selecionados"><FolderPlus className="h-3 w-3" /></Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-zinc-600 hover:text-red-400" onClick={() => { 
                                    const c = fabricCanvasRef.current; 
                                    if(c) { 
                                        const activeObjs = c.getActiveObjects();
                                        activeObjs.forEach(o => c.remove(o));
                                        c.discardActiveObject();
                                        c.requestRenderAll();
                                        setLayers([...c.getObjects()].filter(o => (o as unknown).data?.type !== 'system-paper-bg').reverse());
                                    } 
                                }} title="Excluir Selecionados"><Trash2 className="h-3 w-3" /></Button>
                            </div>
                        </div>
                        <DragDropContext onDragEnd={onDragEnd}>
                            <Droppable droppableId="layers-list">
                                {(provided) => (
                                    <ScrollArea className="flex-1" ref={provided.innerRef} {...provided.droppableProps}>
                                        <div className="p-2 space-y-0.5">
                                            {layers.map((obj, idx) => {
                                                obj.layerIndex = idx; // Assign index for Draggable
                                                return (
                                                    <LayerItem 
                                                        key={obj.data?.id || idx} 
                                                        obj={obj} 
                                                        depth={0} 
                                                        selectedObject={selectedObject}
                                                        fabricCanvas={fabricCanvasRef.current!}
                                                        onRefresh={() => setLayers([...fabricCanvasRef.current!.getObjects()].filter(o => (o as unknown).data?.type !== 'system-paper-bg').reverse())}
                                                        expandedFolders={expandedFolders}
                                                        toggleFolder={toggleFolder}
                                                    />
                                                );
                                            })}
                                            {provided.placeholder}
                                        </div>
                                    </ScrollArea>
                                )}
                            </Droppable>
                        </DragDropContext>
                    </div>
                </div>
            ) : (
                <ScrollArea className="flex-1">
                    <div className="p-4 space-y-6 animate-in slide-in-from-right-4 duration-300">
                        <section className="space-y-4">
                            <Label className="text-[10px] uppercase text-zinc-500 font-extrabold flex items-center justify-between">
                                Página
                            </Label>
                            <div className="p-3 bg-zinc-950/30 rounded-xl border border-white/5 space-y-2">
                                <p className="text-[11px] text-zinc-400 font-mono">{pageSize.toUpperCase()} - {orientation.toUpperCase()}</p>
                                <div className="grid grid-cols-2 gap-2 mt-4">
                                    <Button variant={orientation === 'portrait' ? 'secondary' : 'ghost'} size="sm" onClick={() => setOrientation('portrait')} className="h-7 text-[10px]">Retrato</Button>
                                    <Button variant={orientation === 'landscape' ? 'secondary' : 'ghost'} size="sm" onClick={() => setOrientation('landscape')} className="h-7 text-[10px]">Paisagem</Button>
                                </div>
                            </div>
                        </section>
                        <section className="space-y-4">
                            <Label className="text-[10px] uppercase text-zinc-500 font-extrabold flex items-center justify-between">
                                Sincronização
                            </Label>
                            <div className="p-3 bg-zinc-950/30 rounded-xl border border-white/5 space-y-3">
                                <p className="text-[10px] text-zinc-500 italic">Aplique o design pixel-perfect recomendado para sua unidade de negócio.</p>
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={syncFromRecommended}
                                    className="w-full h-8 text-xs gap-2 border-emerald-500/20 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-400"
                                >
                                    <RefreshCw className="h-3.5 w-3.5" /> Sincronizar com Recomendado
                                </Button>
                            </div>
                        </section>
                        <section className="space-y-4">
                            <Label className="text-[10px] uppercase text-zinc-500 font-extrabold">Variáveis</Label>
                            <div className="space-y-1">
                                {AVAILABLE_VARIABLES.map(v => (
                                    <div key={v.value} onClick={() => addVariable(v.value)} className="p-2 text-[10px] text-zinc-400 bg-zinc-950/40 border border-white/5 rounded-md hover:bg-zinc-800 cursor-pointer">{v.label}</div>
                                ))}
                            </div>
                        </section>
                    </div>
                </ScrollArea>
            )}
        </aside>
      </div>

      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
          <DialogContent className="max-w-4xl h-[85vh] p-0 bg-zinc-950 border-white/10 flex flex-col overflow-hidden">
              <DialogHeader className="px-4 py-2 border-b border-white/10 flex-row items-center justify-between space-y-0">
                  <DialogTitle className="text-white text-xs font-bold uppercase tracking-widest">Visualização do Template</DialogTitle>
                  <DialogDescription className="sr-only">Visualize o template gerado em tempo real.</DialogDescription>
              </DialogHeader>
              <div className="flex-1 bg-zinc-900 overflow-hidden">
                  {previewUrl && <iframe src={previewUrl} className="w-full h-full border-none" title="Preview" />}
              </div>
          </DialogContent>
      </Dialog>

      <Dialog open={importDialogOpen} onOpenChange={(open) => { if(!open) { setImportDialogOpen(false); setPendingFile(null); } }}>
          <DialogContent className="max-w-md bg-zinc-900 border-white/10 text-white">
              <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                      <FileUp className="h-5 w-5 text-emerald-400" />
                      Importação de PDF
                  </DialogTitle>
                  <DialogDescription className="text-zinc-400">
                      Escolha como deseja importar as páginas deste documento para o editor.
                  </DialogDescription>
              </DialogHeader>
              <div className="py-6 space-y-4">
                  <p className="text-sm text-zinc-400">Como você deseja importar as páginas deste documento?</p>
                  
                  {/* Hybrid Import Controls - Integrated into Flow */}
                  <div className="space-y-2 bg-zinc-950/50 p-3 rounded-md border border-white/5">
                        <Label className="text-[10px] uppercase text-zinc-500 font-extrabold mb-2 block">Opções de Camadas</Label>
                        
                        <div className="flex items-start space-x-3">
                            <input 
                                type="checkbox" 
                                id="importImageDialog" 
                                checked={isImageImportEnabled} 
                                onChange={(e) => setIsImageImportEnabled(e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded border-zinc-600 text-emerald-500 focus:ring-emerald-500 bg-zinc-900"
                            />
                            <div className="space-y-0.5">
                                <Label htmlFor="importImageDialog" className="text-xs font-bold text-zinc-300 cursor-pointer">Imagem de Fundo (Guia)</Label>
                                <p className="text-[10px] text-zinc-500">Visual original intacto no fundo.</p>
                            </div>
                        </div>

                        <div className="flex items-start space-x-3">
                            <input 
                                type="checkbox" 
                                id="extractTextDialog" 
                                checked={isTextExtractionEnabled} 
                                onChange={(e) => setIsTextExtractionEnabled(e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded border-emerald-500 text-emerald-500 focus:ring-emerald-500 bg-zinc-900"
                            />
                            <div className="space-y-0.5">
                                <Label htmlFor="extractTextDialog" className="text-xs font-bold text-white cursor-pointer">Extração de Texto</Label>
                                <p className="text-[10px] text-zinc-400">Converte conteúdo em caixas editáveis.</p>
                            </div>
                        </div>
                        <div className="flex items-start space-x-3">
                            <input 
                                type="checkbox" 
                                id="extractSvgDialog" 
                                checked={isSvgExtractionEnabled} 
                                onChange={(e) => setIsSvgExtractionEnabled(e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded border-purple-500 text-purple-500 focus:ring-purple-500 bg-zinc-900"
                            />
                            <div className="space-y-0.5">
                                <Label htmlFor="extractSvgDialog" className="text-xs font-bold text-white cursor-pointer">Vetores (SVG)</Label>
                                <p className="text-[10px] text-zinc-400">Linhas, formas e vetores editáveis. (Experimental)</p>
                            </div>
                        </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                      <Button 
                        variant="outline" 
                        className="justify-start h-auto py-4 px-4 gap-3 bg-zinc-950/50 border-white/5 hover:bg-emerald-500/10 hover:border-emerald-500/30 group"
                        onClick={() => {
                            if (pendingFile) processPDF(pendingFile, 'new');
                            setImportDialogOpen(false);
                        }}
                      >
                          <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0 group-hover:bg-emerald-500/20">
                              <Plus className="h-5 w-5 text-emerald-400" />
                          </div>
                          <div className="text-left">
                              <div className="text-sm font-bold">Criar Novas Páginas</div>
                              <div className="text-[10px] text-zinc-500">Adiciona as páginas ao final do documento atual.</div>
                          </div>
                      </Button>

                      <Button 
                        variant="outline" 
                        className="justify-start h-auto py-4 px-4 gap-3 bg-zinc-950/50 border-white/5 hover:bg-blue-500/10 hover:border-blue-500/30 group"
                        onClick={() => {
                            if (pendingFile) processPDF(pendingFile, 'replace');
                            setImportDialogOpen(false);
                        }}
                      >
                          <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0 group-hover:bg-blue-500/20">
                              <Files className="h-5 w-5 text-blue-400" />
                          </div>
                          <div className="text-left">
                              <div className="text-sm font-bold">Substituir / Mesclar</div>
                              <div className="text-[10px] text-zinc-500">Usa a 1ª pág. como fundo da atual e adiciona as demais.</div>
                          </div>
                      </Button>
                  </div>
              </div>
          </DialogContent>
      </Dialog>
    </div>
  );
};
