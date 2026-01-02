import { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, FabricText, Rect, Circle, Line, Textbox, FabricImage, Group as FabricGroup, Point, loadSVGFromURL, util } from "fabric";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Slider } from "@/core/ui/library/slider";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Separator } from "@/core/ui/library/separator";
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { 
  Save, X, Type, Square, Minus, ImageIcon, Table as TableIcon, 
  Trash2, Copy, Move, AlignLeft, AlignRight, AlignCenter as CenterHorizontal, 
  AlignJustify as CenterVertical, ChevronUp, ChevronDown, 
  Eye, EyeOff, Lock, Unlock, Group, Ungroup, Bold, Italic,
  AlignVerticalJustifyStart as AlignTop,
  AlignVerticalJustifyEnd as AlignBottom,
  Plus, Layers, ZoomIn, ZoomOut, Maximize, Hand, Files,
  ArrowLeft, Circle as CircleIcon, Star, MousePointer, ChevronRight, Settings2, FileUp
} from "lucide-react";
import baraoMadeirasLogo from '@/assets/barao-madeiras-logo.jpg';
import baraoMoveisLogo from '@/assets/barao-moveis-logo.png';
import baraoHubLogo from '@/assets/barao-hub-logo.png';
import { 
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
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
import type { PDFTemplate, PDFElement, PDFPage } from "../utils/PDFRendererEngine";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { generatePDFFromTemplate } from "../utils/PDFRendererEngine";
import * as pdfjs from 'pdfjs-dist';

// Configuração do Worker do PDF.js
// Usando worker local para evitar bloqueios de CDN/Privacy e garantir suporte offline
pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// Constants
const A4_MM_WIDTH = 210;
const A4_MM_HEIGHT = 297;
const SCALE_FACTOR = 4; // 1mm = 4px on screen
const MM_TO_PT = 2.83465; // 1mm = 2.83pt

const ptToPx = (pt: number) => pt * (1 / MM_TO_PT) * SCALE_FACTOR;
const pxToPt = (px: number) => (px / SCALE_FACTOR) * MM_TO_PT;

const AVAILABLE_VARIABLES = [
    { label: "Nome do Cliente", value: "{{customer.name}}" },
    { label: "Documento Cliente", value: "{{customer.document}}" },
    { label: "Telefone Cliente", value: "{{customer.phone}}" },
    { label: "Endereço Cliente", value: "{{customer.address}}" },
    { label: "Número Orçamento", value: "{{number}}" },
    { label: "Data Criação", value: "{{created_at}}" },
    { label: "Válido Até", value: "{{valid_until}}" },
    { label: "Total", value: "{{total}}" },
    { label: "Condições Pagamento", value: "{{payment_terms}}" },
    { label: "Observações", value: "{{notes}}" },
    { label: "Tabela de Itens", value: "{{items_table}}" },
];

export const PDFTemplateDesigner = () => {
  const { id: templateId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const fabricCanvasRef = useRef<FabricCanvas | null>(null);
  const [selectedObject, setSelectedObject] = useState<any>(null);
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

  const [pages, setPages] = useState<PDFPage[]>([
    { elements: [], pageSize: 'a4', orientation: 'portrait' }
  ]);
  const pagesRef = useRef<PDFPage[]>(pages);
  useEffect(() => { pagesRef.current = pages; }, [pages]);
  
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [pagesPanelOpen, setPagesPanelOpen] = useState(true);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const [activeColor, setActiveColor] = useState("#000000");
  const [layers, setLayers] = useState<any[]>([]);
  const [zoomLevel, setZoomLevel] = useState(1.0);
  const [isPanning, setIsPanning] = useState(false);
  const [isHandMode, setIsHandMode] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const [activeSidebarTab, setActiveSidebarTab] = useState<'properties' | 'layers' | 'document'>('properties');
  const [isDragging, setIsDragging] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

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
        canvas.getObjects().forEach(obj => { if ((obj as any).data?.type === 'system-paper-bg' || (obj as any).data?.type === 'system-page-image') canvas.remove(obj); });
        const dims = getDimensions(orient as any, size as any, cw, ch);
        const paperBG = new Rect({
            left: 0, top: 0, width: dims.width, height: dims.height, fill: "#ffffff",
            selectable: false, evented: false, shadow: { color: 'rgba(0,0,0,0.3)', blur: 20, offsetX: 0, offsetY: 0 } as any,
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
                setLayers([...canvasInstance.getObjects()].filter(o => (o as any).data?.type !== 'system-paper-bg').reverse());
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

    const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.key === 'Delete' || e.key === 'Backspace') && canvasInstance) {
            const activeObject = canvasInstance.getActiveObject();
            if (activeObject && (!(activeObject instanceof Textbox) || !activeObject.isEditing)) {
                canvasInstance.remove(activeObject);
                canvasInstance.discardActiveObject();
                canvasInstance.requestRenderAll();
                setSelectedObject(null);
            }
        }
        if (e.code === 'Space' && canvasInstance && !isPanning) {
            setIsPanning(true);
            canvasInstance.defaultCursor = 'grab';
            canvasInstance.selection = false;
            canvasInstance.requestRenderAll();
        }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
        if (e.code === 'Space' && canvasInstance) {
            setIsPanning(false);
            canvasInstance.defaultCursor = isHandMode ? 'grab' : 'default';
            canvasInstance.selection = !isHandMode;
            canvasInstance.renderAll();
        }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
        clearTimeout(timer);
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        if (canvasInstance) {
            canvasInstance.dispose();
            if (fabricCanvasRef.current === canvasInstance) fabricCanvasRef.current = null;
        }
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

  const loadElementsToCanvas = async (elements: PDFElement[], canvas: FabricCanvas) => {
    const elementsToAdd: any[] = [];
    const imagePromises: Promise<void>[] = [];

    elements.forEach(el => {
        const left = (el.x || 0) * SCALE_FACTOR;
        const top = (el.y || 0) * SCALE_FACTOR;
        const width = (el.width || 20) * SCALE_FACTOR;
        const height = (el.height || 20) * SCALE_FACTOR;

        let obj: any;
        if (el.type === 'text') {
            obj = new Textbox(el.content || '', {
                left, top, fontSize: ptToPx(el.fontSize || 12), fill: el.color || "#000000",
                fontFamily: el.fontFamily || "Helvetica", width,
                fontWeight: el.fontStyle?.includes('bold') ? 'bold' : 'normal',
                fontStyle: el.fontStyle?.includes('italic') ? 'italic' : 'normal',
                textAlign: el.textAlign || 'left',
                data: { type: 'text', id: el.id }
            });
            elementsToAdd.push(obj);
        } else if (el.type === 'rect') {
            obj = new Rect({ left, top, width, height, fill: el.color || "#cccccc", stroke: el.stroke || "#000000", strokeWidth: (el.strokeWidth || 0) * SCALE_FACTOR, data: { type: 'rect', id: el.id } });
            elementsToAdd.push(obj);
        } else if (el.type === 'circle') {
            obj = new Circle({ left, top, radius: width/2, fill: el.color || "#cccccc", stroke: el.stroke || "#000000", strokeWidth: (el.strokeWidth || 0) * SCALE_FACTOR, data: { type: 'circle', id: el.id } });
            elementsToAdd.push(obj);
        } else if (el.type === 'line') {
            obj = new Line([0, 0, width, height], { left, top, stroke: el.stroke || el.color || "#000000", strokeWidth: (el.strokeWidth || 1) * SCALE_FACTOR, data: { type: 'line', id: el.id } });
            elementsToAdd.push(obj);
        } else if (el.type === 'image' && el.src) {
            imagePromises.push(FabricImage.fromURL(el.src).then(img => {
                img.set({ left, top, scaleX: width / img.width!, scaleY: height / img.height!, data: { type: 'image', id: el.id, src: el.src } });
                canvas.add(img);
            }));
        } else if (el.type === 'table') {
            obj = new Rect({ left, top, width: 180 * SCALE_FACTOR, height: 40 * SCALE_FACTOR, fill: "rgba(34, 139, 34, 0.1)", stroke: "#228b22", strokeWidth: 2, strokeDashArray: [5, 5], data: { type: 'table', id: el.id } });
            elementsToAdd.push(obj);
        }

        if (obj) {
            obj.set({ angle: el.angle || 0, opacity: el.opacity ?? 1 });
            if (el.type === 'text' && obj instanceof Textbox && el.fontStyle?.includes('underline')) (obj as any).set('underline', true);
        }
    });

    elementsToAdd.forEach(o => canvas.add(o));
    await Promise.all(imagePromises);
    canvas.renderAll();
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

  const processPDF = async (file: File, mode: 'new' | 'replace' = 'new') => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    
    toast({ title: "Importando PDF...", description: "Aguarde o processamento das páginas." });
    
    const reader = new FileReader();
    reader.onload = async (f) => {
        try {
            saveCurrentPageToState();
            const arrayBuffer = f.target?.result as ArrayBuffer;
            
            // Usando a biblioteca importada diretamente
            const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
            const pdf = await loadingTask.promise;
            
            const importedPages: PDFPage[] = [];
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const viewport = page.getViewport({ scale: 2 });
                const canvasEl = document.createElement('canvas');
                const context = canvasEl.getContext('2d');
                canvasEl.height = viewport.height;
                canvasEl.width = viewport.width;
                await page.render({ canvasContext: context!, viewport }).promise;
                const bgImage = canvasEl.toDataURL('image/jpeg', 0.9);
                importedPages.push({
                    elements: [], pageSize: 'custom',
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
                    if (mode === 'replace') {
                        const next = [...prev];
                        next[currentPageIndex] = importedPages[0];
                        if (importedPages.length > 1) {
                            next.splice(currentPageIndex + 1, 0, ...importedPages.slice(1));
                        }
                        return next;
                    }
                    if (replaceFirst) return importedPages;
                    return [...prev, ...importedPages];
                });
                
                setTimeout(() => {
                    const finalIndex = mode === 'replace' ? currentPageIndex : targetIndex;
                    switchPage(finalIndex);
                    toast({ title: "Sucesso!", description: `${pdf.numPages} páginas importadas.` });
                }, 300);
            }
        } catch (err) {
            console.error(err);
            toast({ title: "Erro na importação", description: "Certifique-se que o arquivo é um PDF válido.", variant: "destructive" });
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
                const obj = util.groupSVGElements(objects as any, options as any);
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

  const handleImportPDF = async (e: any) => {
    const file = e.target.files?.[0]; 
    if (file) {
        setPendingFile(file);
        setImportDialogOpen(true);
        e.target.value = '';
    }
  };

  const handleImageUpload = (e: any) => {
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

  const getElementsFromCanvas = (): PDFElement[] => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return [];
      return canvas.getObjects()
          .filter(obj => (obj as any).data?.type && (obj as any).data.type !== 'system-paper-bg')
          .map((obj: any) => {
              const el: PDFElement = {
                  id: obj.data?.id || `el-${Date.now()}`,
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
               };
              if (el.type === 'text' && obj instanceof Textbox) {
                  el.content = obj.text;
                  el.fontSize = pxToPt(obj.fontSize || 16);
                  el.textAlign = obj.textAlign as any;
                  el.fontFamily = obj.fontFamily;
                  let style = 'normal';
                  if (obj.fontWeight === 'bold' && obj.fontStyle === 'italic') style = 'bolditalic';
                  else if (obj.fontWeight === 'bold') style = 'bold';
                  else if (obj.fontStyle === 'italic') style = 'italic';
                  el.fontStyle = style as any;
              }
              if (el.type === 'image') el.src = obj.data?.src;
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
          const blob = new Blob([pdfBytes], { type: 'application/pdf' });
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
    
    const payload = { name: templateName, content: templateData as any, updated_at: new Date().toISOString() };
    
    if (templateId && templateId !== 'new') {
        const { error } = await supabase.from('mod_comercial_pdf_templates').update(payload).eq('id', templateId).eq('hub_company_id', userCompany.companyId);
        if (error) toast({ title: "Erro ao salvar", variant: "destructive" }); else toast({ title: "Salvo!" });
    } else {
        const { error } = await supabase.from('mod_comercial_pdf_templates').insert({ ...payload, hub_company_id: userCompany.companyId });
        if (error) toast({ title: "Erro ao criar", variant: "destructive" }); else { toast({ title: "Criado!" }); handleBack(); }
    }
  };

  const updateSelectedProperty = (property: string, value: any) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const activeObject = canvas.getActiveObject();
    if (!activeObject) return;
    
    if (property === 'fill') activeObject.set('fill', value);
    else if (property === 'fontSize') { if (activeObject instanceof Textbox) activeObject.set('fontSize', ptToPx(value)); }
    else if (property === 'left') activeObject.set('left', value * SCALE_FACTOR);
    else if (property === 'top') activeObject.set('top', value * SCALE_FACTOR);
    else if (property === 'width') {
        if (activeObject instanceof Textbox) activeObject.set('width', value * SCALE_FACTOR);
        else activeObject.set({ width: value * SCALE_FACTOR, scaleX: 1 });
    }
    else if (property === 'height') {
        if (!(activeObject instanceof Textbox)) activeObject.set({ height: value * SCALE_FACTOR, scaleY: 1 });
    }
    else if (property === 'angle') activeObject.set('angle', value);
    else if (property === 'opacity') activeObject.set('opacity', value);
     else if (property === 'fontWeight') activeObject.set('fontWeight', value);
    else if (property === 'fontStyle') activeObject.set('fontStyle', value);
    else if (property === 'fontFamily') activeObject.set('fontFamily', value);
    else if (property === 'stroke') activeObject.set('stroke', value);
    else if (property === 'strokeWidth') activeObject.set('strokeWidth', value * SCALE_FACTOR);
    else if (property === 'underline') (activeObject as any).set('underline', value);
    
    activeObject.setCoords(); 
    fabricCanvas.renderAll();
    setLayers([...fabricCanvas.getObjects()].filter(o => (o as any).data?.type !== 'system-paper-bg').reverse());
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
            const bg = canvas.getObjects().find(o => (o as any).data?.type === 'system-paper-bg');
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

        <aside className="w-[300px] border-l border-white/10 bg-zinc-900 flex flex-col z-10 shadow-2xl relative">
            <div className="flex border-b border-white/5 bg-zinc-950/40 p-1">
                {(['properties', 'layers', 'document'] as const).map(tab => (
                    <button key={tab} onClick={() => setActiveSidebarTab(tab)} className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-tight transition-all rounded-md ${activeSidebarTab === tab ? 'bg-zinc-800 text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'}`}>
                        {tab === 'properties' ? 'Ajustes' : tab === 'layers' ? 'Camadas' : 'Doc'}
                    </button>
                ))}
            </div>

            <ScrollArea className="flex-1">
                {activeSidebarTab === 'properties' && (
                    <div className="p-4 space-y-6 animate-in slide-in-from-right-4 duration-300">
                        {selectedObject ? (
                            <div className="space-y-6">
                                <section className="space-y-4">
                                    <Label className="text-[10px] uppercase text-zinc-500 font-extrabold flex items-center gap-2">Transformar</Label>
                                    <div className="grid grid-cols-2 gap-3 p-3 bg-zinc-950/30 rounded-xl border border-white/5">
                                        {['left', 'top', 'width', 'height'].map(prop => (
                                            <div key={prop} className="space-y-1">
                                                <Label className="text-[9px] text-zinc-500 uppercase font-mono">{prop === 'left' ? 'X' : prop === 'top' ? 'Y' : prop === 'width' ? 'L' : 'H'} (mm)</Label>
                                                <Input type="number" value={Math.round((prop === 'left' || prop === 'top' ? selectedObject[prop] : selectedObject.getScaledWidth()) / SCALE_FACTOR)} onChange={(e) => updateSelectedProperty(prop, Number(e.target.value))} className="h-8 bg-zinc-900 border-none text-xs text-white font-mono" />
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
                                    <Label className="text-[10px] uppercase text-zinc-500 font-extrabold tracking-widest flex items-center justify-between">Aparência <Settings2 className="h-3 w-3 opacity-30" /></Label>
                                    <div className="p-3 bg-zinc-950/30 rounded-xl border border-white/5 space-y-4">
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
                                                <input type="color" value={typeof selectedObject.fill === 'string' ? selectedObject.fill : '#000000'} onChange={(e) => updateSelectedProperty('fill', e.target.value)} className="w-10 h-6 border-none bg-transparent p-0 cursor-pointer opacity-0 absolute" />
                                                <span className="text-[10px] font-mono text-zinc-400 uppercase">{typeof selectedObject.fill === 'string' ? selectedObject.fill : '---'}</span>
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
                                                        <input type="color" value={typeof selectedObject.stroke === 'string' ? selectedObject.stroke : '#000000'} onChange={(e) => updateSelectedProperty('stroke', e.target.value)} className="w-10 h-6 border-none bg-transparent p-0 cursor-pointer opacity-0 absolute" />
                                                        <span className="text-[10px] font-mono text-zinc-400 uppercase">{typeof selectedObject.stroke === 'string' ? selectedObject.stroke : '---'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </section>

                                {selectedObject instanceof Textbox && (
                                    <section className="space-y-4">
                                        <Label className="text-[10px] uppercase text-zinc-500 font-extrabold tracking-widest">Caractere</Label>
                                        <div className="p-3 bg-zinc-950/30 rounded-xl border border-white/5 space-y-4">
                                            <div className="space-y-1">
                                                <Label className="text-[8px] text-zinc-600 uppercase font-mono tracking-tighter">Família da Fonte</Label>
                                                <Select value={selectedObject.fontFamily} onValueChange={(v) => updateSelectedProperty('fontFamily', v)}>
                                                    <SelectTrigger className="h-8 bg-zinc-900 border-none text-[10px] text-zinc-100 focus:ring-0 font-medium">
                                                        <SelectValue placeholder="Fonte" />
                                                    </SelectTrigger>
                                                    <SelectContent className="bg-zinc-900 border-white/10 text-white">
                                                        <SelectItem value="Helvetica" className="text-[10px]">Helvetica (Padrão)</SelectItem>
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
                                                <Button variant={selectedObject.underline ? 'secondary' : 'ghost'} size="icon" title="Sublinhado" className="h-7 w-full" onClick={() => updateSelectedProperty('underline', !selectedObject.underline)}><Type className="h-3 w-3 underline" /></Button>
                                            </div>
                                        </div>
                                    </section>
                                )}
                                <section className="space-y-4">
                                    <Label className="text-[10px] uppercase text-zinc-500 font-extrabold">Organizar</Label>
                                    <div className="p-3 bg-zinc-950/30 rounded-xl border border-white/5 space-y-4">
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
                                <section className="space-y-2 pt-4">
                                    <div className="flex gap-2">
                                        <Button variant="destructive" size="sm" className="flex-1 h-8 gap-2 text-[10px] uppercase font-bold" onClick={() => { fabricCanvasRef.current?.remove(selectedObject); fabricCanvasRef.current?.discardActiveObject(); fabricCanvasRef.current?.renderAll(); setSelectedObject(null); }}><Trash2 className="h-3.5 w-3.5" /> Excluir</Button>
                                        <Button variant="secondary" size="sm" className="flex-1 h-8 gap-2 text-[10px] uppercase font-bold" onClick={() => { selectedObject.clone().then((cloned: any) => { cloned.set({ left: selectedObject.left + 10, top: selectedObject.top + 10 }); fabricCanvasRef.current?.add(cloned); fabricCanvasRef.current?.setActiveObject(cloned); fabricCanvasRef.current?.renderAll(); }); }}><Copy className="h-3.5 w-3.5" /> Duplicar</Button>
                                    </div>
                                </section>
                            </div>
                        ) : (
                            <div className="py-20 flex flex-col items-center opacity-20"><Move className="h-10 w-10 mb-4" /><p className="text-[10px] font-bold uppercase">Nada Selecionado</p></div>
                        )}
                    </div>
                )}

                {activeSidebarTab === 'layers' && (
                    <div className="p-0 flex flex-col h-full animate-in slide-in-from-right-4 duration-300">
                        <div className="p-3 bg-zinc-950/40 border-b border-white/5 space-y-3">
                            <div className="flex items-center justify-between">
                                <Label className="text-[8px] text-zinc-500 uppercase font-black tracking-[0.2em]">Camadas</Label>
                                <div className="flex items-center gap-1">
                                    <Button variant="ghost" size="icon" className="h-5 w-5 text-zinc-600 hover:text-white"><Lock className="h-2.5 w-2.5" /></Button>
                                    <Button variant="ghost" size="icon" className="h-5 w-5 text-zinc-600 hover:text-white"><Trash2 className="h-2.5 w-2.5" /></Button>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center"><Label className="text-[8px] text-zinc-600 uppercase font-bold">Opacidade Geral</Label><span className="text-[8px] text-emerald-500/70 font-mono">100%</span></div>
                                <Slider disabled value={[100]} max={100} step={1} className="opacity-30" />
                            </div>
                        </div>
                        <ScrollArea className="flex-1">
                            <div className="p-2 space-y-0.5">
                                {layers.map((obj, idx) => {
                                    const isSelected = selectedObject === obj;
                                    const typeIcon = obj.data?.type === 'text' ? <Type className="h-2.5 w-2.5" /> : (obj.data?.type === 'image' ? <ImageIcon className="h-2.5 w-2.5" /> : <Square className="h-2.5 w-2.5" />);
                                    return (
                                        <div key={idx} onClick={() => { fabricCanvasRef.current?.setActiveObject(obj); fabricCanvasRef.current?.requestRenderAll(); }} className={`flex items-center gap-3 p-2 rounded-md cursor-pointer transition-all group ${isSelected ? 'bg-zinc-800 border-zinc-700 shadow-inner' : 'hover:bg-zinc-800/40 border-transparent'} border`}>
                                            <div onClick={(e) => { e.stopPropagation(); obj.set('visible', !obj.visible); fabricCanvasRef.current?.renderAll(); setLayers([...layers]); }} className={`w-4 flex justify-center ${obj.visible ? 'text-zinc-400' : 'text-zinc-700'}`}>
                                                {obj.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                                            </div>
                                            <div className="w-8 h-8 bg-zinc-950 flex items-center justify-center rounded border border-white/5 text-zinc-600 bg-center bg-cover bg-no-repeat overflow-hidden relative">
                                                {typeIcon}
                                                {obj.data?.type === 'image' && obj.data.src && <img src={obj.data.src} className="absolute inset-0 w-full h-full object-cover opacity-50" />}
                                                {isSelected && <div className="absolute inset-0 border border-emerald-500/50" />}
                                            </div>
                                            <div className="flex-1 overflow-hidden">
                                                <p className={`text-[10px] font-medium truncate ${isSelected ? 'text-zinc-100' : 'text-zinc-500'}`}>{obj.data?.type || obj.type}{obj.text && <span className="text-zinc-700 ml-1">"{obj.text.substring(0,8)}..."</span>}</p>
                                            </div>
                                             <Button variant="ghost" size="icon" className={`h-6 w-6 text-zinc-700 ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} onClick={(e) => { e.stopPropagation(); const c = fabricCanvasRef.current; if(c) { c.remove(obj); c.requestRenderAll(); } }}><Trash2 className="h-2.5 w-2.5" /></Button>
                                        </div>
                                    );
                                })}
                            </div>
                        </ScrollArea>
                    </div>
                )}

                {activeSidebarTab === 'document' && (
                    <div className="p-4 space-y-6">
                        <section className="space-y-4">
                            <Label className="text-[10px] uppercase text-zinc-500 font-extrabold">Página</Label>
                            <div className="p-3 bg-zinc-950/30 rounded-xl border border-white/5 space-y-2">
                                <p className="text-[11px] text-zinc-400 font-mono">{pageSize.toUpperCase()} - {orientation.toUpperCase()}</p>
                                <div className="grid grid-cols-2 gap-2 mt-4">
                                    <Button variant={orientation === 'portrait' ? 'secondary' : 'ghost'} size="sm" onClick={() => setOrientation('portrait')} className="h-7 text-[10px]">Retrato</Button>
                                    <Button variant={orientation === 'landscape' ? 'secondary' : 'ghost'} size="sm" onClick={() => setOrientation('landscape')} className="h-7 text-[10px]">Paisagem</Button>
                                </div>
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
                )}
            </ScrollArea>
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
