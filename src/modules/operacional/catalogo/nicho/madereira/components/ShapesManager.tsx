import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, Copy, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useToast } from "@/core/ui/hooks/useToast";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/core/ui/library/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/core/ui/library/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Badge } from "@/core/ui/library/badge";
import { Switch } from "@/core/ui/library/switch";
import { Textarea } from "@/core/ui/library/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/core/ui/library/tooltip";
import { DimensionShape, useDimensionShapes } from "../hooks/useDimensionShapes";
import { ModuleDataTable, ModuleTableColumn } from "@/core/ui/Layout/module-ui";
import { WizardLayout, WizardStep } from "@/core/ui/layouts/WizardLayout";
import { Package, Ruler, ListOrdered } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/core/ui/utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/core/ui/library/form";

const shapeFormSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(1, "Nome é obrigatório"),
    code: z.string().optional(),
    description: z.string().optional(),
    comments: z.string().optional(),
    sort_order: z.coerce.number().default(0),
    is_active: z.boolean().default(true),
    
    // Axes and Labels
    order_sequence: z.array(z.string()).default(["width", "height", "length"]),
    label_width: z.string().default("Largura"),
    description_width: z.string().optional(),
    label_height: z.string().default("Altura"),
    description_height: z.string().optional(),
    label_length: z.string().default("Comprimento"),
    description_length: z.string().optional(),
});

type ShapeFormValues = z.infer<typeof shapeFormSchema>;

const SHAPE_COLUMNS: ModuleTableColumn[] = [
    { id: 'sort_order', label: 'Ordem', width: '80px' },
    { id: 'status', label: 'Status', width: '100px' },
    { id: 'code', label: 'Código', width: '100px' },
    { id: 'name', label: 'Nome' },
    { id: 'labels', label: 'Eixos' },
    { id: 'description', label: 'Descrição' }, // Hidden on small screens usually
    { id: 'comments', label: 'Observações' },
    { id: 'actions', label: 'Ações', align: 'right', width: '120px' }
];

import { forwardRef, useImperativeHandle } from "react";

export interface ShapesManagerHandle {
    handleCreate: () => void;
}

interface ShapesManagerProps {
    search?: string;
}

export const ShapesManager = forwardRef<ShapesManagerHandle, ShapesManagerProps>(({ search = "" }, ref) => {
    const { data: companyData } = useCompanyScope();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingShape, setEditingShape] = useState<DimensionShape | null>(null);
    const [warningDialogOpen, setWarningDialogOpen] = useState(false);
    const [shapeToEdit, setShapeToEdit] = useState<DimensionShape | null>(null);
    const [usageCount, setUsageCount] = useState<number>(0);
    
    // Wizard State
    const [currentStep, setCurrentStep] = useState(0);
    const [completedSteps, setCompletedSteps] = useState<number[]>([]);

    const steps: WizardStep[] = [
        { id: 'identification', title: 'Identificação', icon: Package, description: 'Dados básicos da forma' },
        { id: 'axes', title: 'Eixos & Dimensões', icon: Ruler, description: 'Configuração dos eixos físicos' },
        { id: 'sequence', title: 'Sequência & Código', icon: ListOrdered, description: 'Ordem de digitação e código' }
    ];
    
    // Pagination & Sorting
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(50);
    const [sortColumn, setSortColumn] = useState<string | null>('name');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

    // Initial state for form
    const form = useForm<ShapeFormValues>({
        resolver: zodResolver(shapeFormSchema),
        defaultValues: {
            name: "",
            code: "",
            description: "",
            comments: "",
            sort_order: 0,
            label_width: "Largura",
            description_width: "",
            label_height: "Altura",
            description_height: "",
            label_length: "Comprimento",
            description_length: "",
            order_sequence: ["width", "height", "length"],
            is_active: true
        }
    });

    // Watch values for auto-code generation
    const watchedLabels = form.watch(['label_width', 'label_height', 'label_length', 'order_sequence']);
    const [labelWidth, labelHeight, labelLength, orderSequence] = watchedLabels;

    // Auto-generate code in creation mode (or when code is empty/auto)
    useEffect(() => {
        if (!editingShape) {
             const activeLabels = orderSequence.map((axis: string) => {
                if (axis === 'width') return labelWidth || 'Largura';
                if (axis === 'height') return labelHeight || 'Altura';
                if (axis === 'length') return labelLength || 'Comprimento';
                return '';
            });
            // Use first letter of the Custom Label (or fallback)
            const autoCode = activeLabels.map(l => l.substring(0, 1).toUpperCase()).join('x');
            
            // Only update if not manually edited? For now, always update in creation mode per request.
            form.setValue('code', autoCode);
        }
    }, [labelWidth, labelHeight, labelLength, orderSequence, editingShape, form]);

    const { shapes } = useDimensionShapes();

    // Check usage before editing
    const checkUsageAndEdit = async (shape: DimensionShape) => {
        const { count, error } = await supabase
            .from(TABLES.CATALOG_DIMENSION_SCHEMAS)
            .select('id', { count: 'exact', head: true })
            .eq('shape_id', shape.id);
        
        if (error) {
            console.error(error);
            return;
        }

        if (count && count > 0) {
            setUsageCount(count);
            setShapeToEdit(shape);
            setWarningDialogOpen(true);
        } else {
            handleEdit(shape);
        }
    };

    const saveMutation = useMutation({
        mutationFn: async (values: ShapeFormValues) => {
            const payload = {
                ...values,
                hub_company_id: companyData.companyId,
                is_standard: false // Always false for user created shapes
            };

            if (editingShape) {
                const { error } = await supabase
                    .from(TABLES.CATALOG_DIMENSION_SHAPES)
                    .update(payload)
                    .eq('id', editingShape.id);
                if (error) throw error;
            } else {
                const { error } = await supabase
                    .from(TABLES.CATALOG_DIMENSION_SHAPES)
                    .insert(payload);
                if (error) throw error;
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['dimension-shapes'] });
            setIsDialogOpen(false);
            toast({ title: "Sucesso", description: "Forma salva com sucesso!" });
            setEditingShape(null);
            form.reset({
                name: "",
                code: "",
                description: "",
                comments: "",
                sort_order: 0,
                label_width: "Largura",
                description_width: "",
                label_height: "Altura",
                description_height: "",
                label_length: "Comprimento",
                description_length: "",
                order_sequence: ["width", "height", "length"],
                is_active: true
            });
        },
        onError: (err: any) => {
            console.error(err);
            toast({ title: "Erro", description: err.message, variant: "destructive" });
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
             // Check if used by any schema
             const { count, error: checkError } = await supabase
                .from(TABLES.CATALOG_DIMENSION_SCHEMAS)
                .select('id', { count: 'exact', head: true })
                .eq('shape_id', id);
            
            if (checkError) throw checkError;
            if (count && count > 0) throw new Error(`Esta forma está sendo usada por ${count} regras dimensional(is). Remova as dependências antes de excluir.`);

            const { error } = await supabase.from(TABLES.CATALOG_DIMENSION_SHAPES).delete().eq('id', id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['dimension-shapes'] });
            toast({ title: "Sucesso", description: "Forma removida!" });
        },
        onError: (err: any) => {
            toast({ title: "Não é possível excluir", description: err.message, variant: "destructive" });
        }
    });

    const handleEdit = (shape: DimensionShape) => {
        form.reset({
            name: shape.name,
            code: shape.code || "",
            description: shape.description || "",
            comments: shape.comments || "",
            sort_order: shape.sort_order || 0,
            label_width: shape.label_width,
            description_width: shape.description_width || "",
            label_height: shape.label_height,
            description_height: shape.description_height || "",
            label_length: shape.label_length,
            description_length: shape.description_length || "",
            order_sequence: shape.order_sequence || ["width", "height", "length"],
            is_active: shape.is_active
        });
        setEditingShape(shape);
        setIsDialogOpen(true);
        setCurrentStep(0);
        setCompletedSteps([0, 1, 2]); // Assume existing shapes are valid
    };

    const handleDuplicate = (shape: DimensionShape) => {
        setEditingShape(null); // Creating new
        form.reset({
            name: `${shape.name} (Cópia)`,
            code: "", // Reset code for new shape
            description: shape.description || "",
            comments: shape.comments || "",
            sort_order: (shape.sort_order || 0) + 10,
            label_width: shape.label_width,
            description_width: shape.description_width || "",
            label_height: shape.label_height,
            description_height: shape.description_height || "",
            label_length: shape.label_length,
            description_length: shape.description_length || "",
            order_sequence: shape.order_sequence || ["width", "height", "length"],
            is_active: true
        });
        setIsDialogOpen(true);
        setCurrentStep(0);
        // If warning dialog was open, close it
        setWarningDialogOpen(false);
        setShapeToEdit(null);
    };


    
    // Render Cell Helper
    const renderShapeCell = (colId: string, shape: DimensionShape) => {
        switch (colId) {
            case 'sort_order':
                return <span className="text-muted-foreground">{shape.sort_order || 0}</span>;
            case 'status':
                return shape.is_active ? 
                    <Badge className="bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25 border-emerald-200">Ativo</Badge> : 
                    <Badge variant="outline" className="text-muted-foreground bg-muted/50">Inativo</Badge>;
            case 'code':
                return <Badge variant="outline" className="font-mono">{shape.code || '-'}</Badge>;
            case 'name':
                return <span className="font-bold">{shape.name}</span>;
            case 'description':
                return <span className="text-muted-foreground text-xs truncate max-w-[200px] block" title={shape.description || ''}>{shape.description}</span>;
            case 'comments':
                return <span className="text-muted-foreground text-xs italic truncate max-w-[200px] block" title={shape.comments || ''}>{shape.comments}</span>;
            case 'labels':
                if (!shape.order_sequence || shape.order_sequence.length === 0) return <span className="text-muted-foreground text-xs italic">Nenhum</span>;
                
                return (
                    <div className="flex flex-col gap-1 my-1">
                        {shape.order_sequence.map((axis) => {
                             const label = axis === 'width' ? shape.label_width : axis === 'height' ? shape.label_height : shape.label_length;
                             const original = axis === 'width' ? 'Largura' : axis === 'height' ? 'Altura' : 'Comprimento';
                             const letter = axis === 'width' ? 'X' : axis === 'height' ? 'Y' : 'Z';
                             
                             return (
                                 <div key={axis} className="flex items-center gap-2 text-xs">
                                     <Badge variant="outline" className="h-5 w-5 bg-muted p-0 flex items-center justify-center border-muted-foreground/30 text-[10px] text-muted-foreground font-mono">
                                        {letter}
                                     </Badge>
                                     <span className="text-muted-foreground w-20 text-[10px] uppercase font-bold tracking-tight text-right">{original}</span>
                                     <span className="text-muted-foreground/30 mx-1">→</span>
                                     <Badge variant="secondary" className="font-semibold truncate text-foreground bg-primary/5 text-primary border-primary/10 hover:bg-primary/10">
                                        {label}
                                     </Badge>
                                 </div>
                             );
                        })}
                    </div>
                );
            case 'sequence':
                 return (
                     <div className="flex gap-1">
                        {shape.order_sequence.map((axis, idx) => (
                            <Badge key={idx} variant="outline" className="text-[10px] uppercase">
                                {idx + 1}. {axis}
                            </Badge>
                        ))}
                     </div>
                 );
            case 'type':
                return shape.is_standard ? (
                    <Badge variant="secondary" className="text-[10px]">Padrão</Badge>
                ) : (
                    <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">Personalizado</Badge>
                );
            case 'actions':
                return (
                    <div className="flex justify-end gap-1">
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-primary/80 hover:text-primary" onClick={() => handleDuplicate(shape)}>
                                        <Copy className="h-4 w-4" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>Duplicar {shape.is_standard ? 'como Personalizado' : 'Forma'}</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

                        {!shape.is_standard && (
                            <>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => checkUsageAndEdit(shape)}>
                                    <Pencil className="h-4 w-4" />
                                </Button>
                                <Button 
                                    variant="ghost" size="icon" 
                                    className="h-8 w-8 hover:text-destructive" 
                                    onClick={() => { if(confirm("Excluir esta forma?")) deleteMutation.mutate(shape.id); }}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </>
                        )}
                    </div>
                );
            default:
                return null;
        }
    };

    // Sorting & Pagination Logic
    const paginatedShapes = React.useMemo(() => {
        let result = shapes.filter(s => 
            s.name.toLowerCase().includes(search.toLowerCase())
        );
        
        if (sortColumn) {
            result.sort((a: any, b: any) => {
                const valA = a[sortColumn] || '';
                const valB = b[sortColumn] || '';
                 if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
                if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
                return 0;
            });
        }

        if (pageSize === -1) return result;
        const start = (page - 1) * pageSize;
        return result.slice(start, start + pageSize);
    }, [shapes, page, pageSize, sortColumn, sortDirection]);

    const handleCreate = () => {
        setEditingShape(null);
        form.reset({
            name: "",
            code: "",
            description: "",
            comments: "",
            sort_order: 0,
            label_width: "Largura",
            description_width: "",
            label_height: "Altura",
            description_height: "",
            label_length: "Comprimento",
            description_length: "",
            order_sequence: ["width", "height", "length"],
            is_active: true
        });
        setIsDialogOpen(true);
        setCurrentStep(0);
        setCompletedSteps([]);
    };

    useImperativeHandle(ref, () => ({
        handleCreate
    }));

    // Wizard Logic
    const moveAxis = (index: number, direction: 'up' | 'down') => {
        const currentOrder = form.getValues('order_sequence');
        const newOrder = [...currentOrder];
        if (direction === 'up' && index > 0) {
            [newOrder[index], newOrder[index - 1]] = [newOrder[index - 1], newOrder[index]];
        } else if (direction === 'down' && index < newOrder.length - 1) {
            [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
        }
        form.setValue('order_sequence', newOrder);
    };

    const validateStep = async (stepIndex: number) => {
        let fieldsToValidate: (keyof ShapeFormValues)[] = [];
        
        switch(steps[stepIndex].id) {
            case 'identification':
                fieldsToValidate = ['name', 'sort_order'];
                break;
            // Add other steps as needed, e.g., if Axes required specific validation
        }

        if (fieldsToValidate.length > 0) {
            const result = await form.trigger(fieldsToValidate);
            return result;
        }
        return true;
    };

    const handleNext = async () => {
        const isValid = await validateStep(currentStep);
        if (isValid) {
            setCompletedSteps(prev => {
                if (!prev.includes(currentStep)) return [...prev, currentStep];
                return prev;
            });
            setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
        }
    };

    const renderStepContent = () => {
        switch (steps[currentStep].id) {
            case 'identification':
                return (
                    <div className="flex flex-col h-full py-2 animate-in fade-in slide-in-from-right-4 duration-300">
                        <div className="space-y-6">
                            {/* Status Alert for In-Use */}
                            {usageCount > 0 && editingShape && (
                                <div className="bg-amber-50 dark:bg-amber-900/10 p-3 rounded-lg border border-amber-100 dark:border-amber-900/30 text-xs text-amber-800 dark:text-amber-400 flex items-center gap-3">
                                    <AlertTriangle className="w-4 h-4 shrink-0" />
                                    <span>Esta forma está em uso por <strong>{usageCount}</strong> regras. Alterações podem impactar registros existentes.</span>
                                </div>
                            )}

                            <div className="grid grid-cols-12 gap-5 items-end">
                                {/* 1. Ordem */}
                                <div className="col-span-1">
                                    <FormField
                                        control={form.control}
                                        name="sort_order"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Pos</FormLabel>
                                                <FormControl>
                                                    <Input {...field} type="number" className="h-10 text-center font-mono px-1" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                {/* 2. Nome da Forma */}
                                <div className="col-span-7">
                                    <FormField
                                        control={form.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Nome da Forma <span className="text-red-500">*</span></FormLabel>
                                                <FormControl>
                                                    <Input {...field} placeholder="Ex: Retangular" className="h-10" autoFocus />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                {/* 3. Código (Manual) */}
                                <div className="col-span-4">
                                    <FormField
                                        control={form.control}
                                        name="code"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Código Manual</FormLabel>
                                                <FormControl>
                                                    <Input {...field} placeholder="Ex: R, C" className="h-10 text-center font-mono uppercase" maxLength={5} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Description and Comments pushed to bottom */}
                        <div className="mt-auto space-y-4 pt-10">
                            <FormField
                                control={form.control}
                                name="description"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Descrição Curta</FormLabel>
                                        <FormControl>
                                            <Textarea {...field} placeholder="Descrição curta para uso interno..." className="min-h-[100px] resize-none py-3" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="comments"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Observações Técnicas</FormLabel>
                                        <FormControl>
                                            <Textarea {...field} placeholder="Detalhes relevantes..." className="min-h-[100px] resize-none py-3" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                    </div>
                );
            case 'axes':
                return (
                    <div className="space-y-4 py-2 animate-in fade-in slide-in-from-right-4 duration-300">
                         <div className="bg-blue-50/50 dark:bg-blue-900/10 p-3 rounded-lg border border-blue-100 dark:border-blue-900/30 text-sm text-muted-foreground mb-4 flex items-center gap-3">
                            <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-full">
                                <Ruler className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            </div>
                             Selecione quais eixos esta forma possui e personalize seus nomes e descrições para o usuário final.
                         </div>

                        <div className="grid gap-4">
                        {['width', 'height', 'length'].map((axis) => {
                             const isWidth = axis === 'width';
                             const isHeight = axis === 'height';
                             
                             const toggleAxis = (checked: boolean) => {
                                 // We need to use getValues and setValue from form to ensure we have latest state
                                 const currentSeq = form.getValues('order_sequence');
                                 let newSeq = [...currentSeq];
                                 if (checked) {
                                     if (!newSeq.includes(axis)) newSeq.push(axis);
                                 } else {
                                     newSeq = newSeq.filter(a => a !== axis);
                                 }
                                 form.setValue('order_sequence', newSeq); // This will trigger watch
                             };

                             // We can't use hooks inside map, so we rely on the component-level watched values
                             // defined earlier: const [..., orderSequence] = watchedLabels;
                             const isActive = orderSequence.includes(axis);

                             return (
                                 <div key={axis} className={cn("border rounded-xl p-4 transition-all duration-300", isActive ? "bg-card border-primary/20 shadow-sm ring-1 ring-primary/5" : "bg-muted/30 opacity-60 grayscale-[0.5]")}>
                                     <div className="flex items-start gap-4">
                                         <div className="pt-3">
                                             <Switch checked={isActive} onCheckedChange={toggleAxis} className="data-[state=checked]:bg-primary" />
                                         </div>
                                         <div className="flex-1 space-y-4">
                                             <div className="flex items-center gap-2 pt-2">
                                                 <Badge variant="outline" className="font-mono h-6 w-6 flex items-center justify-center bg-muted/50">{isWidth ? 'X' : isHeight ? 'Y' : 'Z'}</Badge>
                                                 <span className="font-bold text-lg tracking-tight">{isWidth ? 'Largura' : isHeight ? 'Altura' : 'Comprimento'}</span>
                                             </div>
                                             
                                             {isActive && (
                                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 pt-2">
                                                     <div className="space-y-1.5">
                                                         <FormField
                                                            control={form.control}
                                                            name={isWidth ? 'label_width' : isHeight ? 'label_height' : 'label_length'}
                                                            render={({ field }) => (
                                                                <FormItem>
                                                                    <FormLabel className="text-xs uppercase text-muted-foreground font-bold tracking-wider">Label de Exibição</FormLabel>
                                                                    <FormControl>
                                                                        <Input {...field} placeholder={`Ex: ${isWidth ? 'Espessura' : isHeight ? 'Pé Direito' : 'Profundidade'}`} className="bg-background" />
                                                                    </FormControl>
                                                                    <FormMessage />
                                                                </FormItem>
                                                            )}
                                                         />
                                                     </div>
                                                     <div className="space-y-1.5">
                                                        <FormField
                                                            control={form.control}
                                                            name={isWidth ? 'description_width' : isHeight ? 'description_height' : 'description_length'}
                                                            render={({ field }) => (
                                                                <FormItem>
                                                                    <FormLabel className="text-xs uppercase text-muted-foreground font-bold tracking-wider">Descrição (Tooltip/Ajuda)</FormLabel>
                                                                    <FormControl>
                                                                        <Input {...field} placeholder="Ex: Medida da base do móvel" className="bg-background" />
                                                                    </FormControl>
                                                                    <FormMessage />
                                                                </FormItem>
                                                            )}
                                                         />
                                                     </div>
                                                 </div>
                                             )}
                                         </div>
                                     </div>
                                 </div>
                             )
                        })}
                        </div>
                    </div>
                );
            case 'sequence':
                return (
                    <div className="space-y-8 py-2 animate-in fade-in slide-in-from-right-4 duration-300">
                        
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label className="text-base font-semibold">Código da Forma</Label>
                                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">Gerado automaticamente</span>
                            </div>
                            <div className="p-6 bg-muted/20 border rounded-xl flex items-center justify-center gap-2">
                                {orderSequence.map((axis: string, idx: number) => {
                                    const code = form.watch('code') || "";
                                    const segments = code.split('x');
                                    const currentSegment = segments[idx] || '';
                                    return (
                                        <div key={axis} className="flex items-center gap-2">
                                            <div className="relative group">
                                                <Input 
                                                    value={currentSegment}
                                                    onChange={(e) => {
                                                        const newSegments = [...segments];
                                                        while(newSegments.length < orderSequence.length) newSegments.push("");
                                                        newSegments[idx] = e.target.value;
                                                        form.setValue('code', newSegments.join('x'));
                                                    }}
                                                    className="h-12 w-16 text-center text-lg font-mono font-bold uppercase shadow-sm border-2 focus-visible:ring-offset-2"
                                                    maxLength={2}
                                                />
                                                <div className="absolute -top-6 left-0 right-0 text-center">
                                                    <span className="text-[10px] font-bold text-muted-foreground uppercase">{axis === 'width' ? 'X' : axis === 'height' ? 'Y' : 'Z'}</span>
                                                </div>
                                            </div>
                                            {idx < orderSequence.length - 1 && (
                                                <span className="text-muted-foreground/50 font-black text-xl select-none">×</span>
                                            )}
                                        </div>
                                    );
                                })}
                                {orderSequence.length === 0 && <span className="text-sm text-muted-foreground italic">Nenhum eixo configurado</span>}
                            </div>
                            <p className="text-xs text-muted-foreground text-center">
                                Este código será usado para identificar a forma em fórmulas e composições.
                            </p>
                        </div>

                         <div className="space-y-3">
                             <div className="flex items-center justify-between">
                                <Label className="text-base font-semibold">Sequência de Digitação</Label>
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger>
                                            <div className="flex items-center gap-1 text-xs text-primary cursor-help">
                                                <ListOrdered className="w-3 h-3" />
                                                <span>Como funciona?</span>
                                            </div>
                                        </TooltipTrigger>
                                        <TooltipContent className="max-w-xs">
                                            Define a ordem em que os campos aparecerão para o usuário ao digitar as medidas.
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                             </div>

                             <div className="border rounded-xl overflow-hidden bg-muted/10">
                                {orderSequence.length === 0 && <div className="p-8 text-center text-muted-foreground italic">Volte ao passo anterior para selecionar eixos.</div>}
                                {orderSequence.length > 0 && (
                                    <div className="grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-4 p-3 bg-muted/30 border-b text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                                        <div className="w-8 text-center">#</div>
                                        <div>Eixo</div>
                                        <div>Campo Original</div>
                                        <div>Label Final</div>
                                        <div className="text-right pr-2">Ordenar</div>
                                    </div>
                                )}
                                <div className="divide-y">
                                {orderSequence.map((axis: string, idx: number) => {
                                    const isFirst = idx === 0;
                                    const isLast = idx === orderSequence.length - 1;
                                    
                                    // Watch labels directly or use helper if needed, but watch is safer for immediate updates
                                    // Though cleaner to use values from form.getValues or watch
                                    const label = axis === 'width' ? form.watch('label_width') : axis === 'height' ? form.watch('label_height') : form.watch('label_length');
                                    const original = axis === 'width' ? 'Largura' : axis === 'height' ? 'Altura' : 'Comprimento';
                                    const letter = axis === 'width' ? 'X' : axis === 'height' ? 'Y' : 'Z';

                                    return (
                                        <div key={axis} className="grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-4 p-3 items-center hover:bg-background transition-colors">
                                            <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground font-mono text-xs flex items-center justify-center font-bold border">
                                                {idx + 1}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline">{letter}</Badge>
                                            </div>
                                            <div className="text-xs font-medium text-muted-foreground">
                                                {original}
                                            </div>
                                            <div>
                                                <Badge variant="secondary" className="font-bold border-primary/10 text-primary bg-primary/5">
                                                    {label}
                                                </Badge>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="h-7 w-7 rounded-full" 
                                                    disabled={isFirst}
                                                    onClick={() => moveAxis(idx, 'up')}
                                                >
                                                    <ArrowUp className="w-3 h-3" />
                                                </Button>
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="h-7 w-7 rounded-full" 
                                                    disabled={isLast}
                                                    onClick={() => moveAxis(idx, 'down')}
                                                >
                                                    <ArrowDown className="w-3 h-3" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                                </div>
                             </div>
                        </div>
                    </div>
                );
            default: return null;
        }
    };

    return (
        <>
            <ModuleDataTable
                data={paginatedShapes}
                columns={SHAPE_COLUMNS}
                renderCell={renderShapeCell}
                isLoading={false}
                
                page={page}
                pageSize={pageSize}
                totalCount={shapes.length}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                
                sortColumn={sortColumn}
                sortDirection={sortDirection}
                onSort={(col) => {
                    if (sortColumn === col) {
                        setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                    } else {
                        setSortColumn(col);
                        setSortDirection('asc');
                    }
                }}
            />

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-5xl max-h-[90vh] w-full h-full flex flex-col p-0 overflow-hidden bg-background outline-none">
                    <DialogTitle className="sr-only">
                        {editingShape ? 'Editar Forma' : 'Nova Forma'}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        Assistente para {editingShape ? 'edição' : 'criação'} de formas dimensionais.
                    </DialogDescription>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit((data) => saveMutation.mutate(data))} className="flex flex-col h-full">
                            <WizardLayout
                                title={editingShape ? 'Editar Forma' : 'Nova Forma'}
                                subTitle={
                                    <div className="flex items-center justify-between w-full">
                                        <div className="flex items-center gap-2 text-xs">
                                            {currentStep > 0 && (
                                                <>
                                                    <span className="font-bold text-foreground">{form.watch('name')}</span>
                                                    <span className="text-muted-foreground/30">•</span>
                                                    <Badge variant="outline" className="font-mono text-[10px] h-5 bg-muted/30">
                                                        {form.watch('code') || 'SEM CÓDIGO'}
                                                    </Badge>
                                                    <span className="text-muted-foreground/30">•</span>
                                                    <span className="text-muted-foreground">Posição: {form.watch('sort_order')}</span>
                                                </>
                                            )}
                                        </div>
                                        
                                        <div className="flex items-center gap-3">
                                            <FormField
                                                control={form.control}
                                                name="is_active"
                                                render={({ field }) => (
                                                    <div className="flex items-center gap-2">
                                                        <span className={cn(
                                                            "text-[10px] font-bold uppercase tracking-wider",
                                                            field.value ? "text-emerald-600" : "text-muted-foreground"
                                                        )}>
                                                            {field.value ? 'Ativo' : 'Inativo'}
                                                        </span>
                                                        <FormControl>
                                                            <Switch 
                                                                checked={field.value} 
                                                                onCheckedChange={field.onChange} 
                                                                className="scale-75"
                                                            />
                                                        </FormControl>
                                                    </div>
                                                )}
                                            />
                                        </div>
                                    </div>
                                }
                                steps={steps}
                                currentStep={currentStep}
                                completedSteps={completedSteps}
                                onCancel={() => setIsDialogOpen(false)}
                                onStepClick={(step) => setCurrentStep(step)}
                                onNext={handleNext}
                                onPrevious={() => setCurrentStep(curr => Math.max(curr - 1, 0))}
                                onFinish={form.handleSubmit((data) => saveMutation.mutate(data))}
                                isFirstStep={currentStep === 0}
                                isLastStep={currentStep === steps.length - 1}
                                isNextDisabled={false} // Validated on click now
                                isLoading={saveMutation.isPending}
                            >
                                {renderStepContent()}
                            </WizardLayout>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>






             <AlertDialog open={warningDialogOpen} onOpenChange={setWarningDialogOpen}>
                <AlertDialogContent className="sm:max-w-[600px] border-l-4 border-l-amber-500">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2 text-amber-700 text-xl">
                             <AlertTriangle className="h-6 w-6" />
                             Atenção: Forma em Uso
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-base text-foreground/80 mt-2">
                            Esta forma está vinculada a <strong>{usageCount}</strong> regras dimensionais no sistema.
                        </AlertDialogDescription>
                        <div className="mt-4 p-3 bg-amber-50 rounded-lg text-amber-800 text-sm border border-amber-100">
                            <strong>Impacto Crítico:</strong> Alterar eixos, códigos ou labels aqui afetará automaticamente o funcionamento de todos os produtos que utilizam essas regras.
                        </div>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2 sm:gap-0">
                        <AlertDialogCancel onClick={() => setWarningDialogOpen(false)} className="mt-0">Cancelar</AlertDialogCancel>
                        <div className="flex gap-2 w-full sm:w-auto justify-end">
                            <AlertDialogAction 
                                onClick={() => { 
                                    if (shapeToEdit) handleDuplicate(shapeToEdit); 
                                    setWarningDialogOpen(false); 
                                }}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                <Copy className="mr-2 h-4 w-4" />
                                Duplicar (Recomendado)
                            </AlertDialogAction>
                            <Button 
                                variant="outline" 
                                className="border-amber-200 text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                                onClick={() => {
                                    if (shapeToEdit) handleEdit(shapeToEdit);
                                    setWarningDialogOpen(false);
                                }}
                            >
                                <Pencil className="mr-2 h-4 w-4" />
                                Editar Mesmo Assim
                            </Button>
                        </div>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
});

ShapesManager.displayName = "ShapesManager";

function XIcon({className}: {className?: string}) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 6 6 18"/><path d="m6 6 18 12"/></svg>
    )
}
