import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { 
  AlertCircle, 
  Boxes, 
  Calendar as CalendarIcon, 
  Check, 
  ChevronRight,
  FileText,
  Loader2,
  Plus,
  X
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/core/ui/utils";
import { WallSection } from "@/core/ui/Layout/WallFormLayout";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PanelHeader } from "@/core/ui/Layout/module-ui";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/core/ui/library/form";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/core/ui/library/select";
import {
  Dialog,
  DialogContent,
} from "@/core/ui/library/dialog";
import { DatePicker } from '@/core/ui/library/calendar';
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription, AlertTitle } from "@/core/ui/library/alert";

import { useCreateDofLote } from "../../hooks/useCreateDofLote";
import { useCheckDofExists } from "../../hooks/useCheckDofExists";
import { type CreateDofLoteFormData, createDofLoteSchema } from "../../schemas/dof.schema";
import { COLOR_TAGS } from "../../types/dof.types";
import { StockDistributionSection, type StockPieceDistribution } from "./StockDistributionSection";
import { MultiFileUpload } from "./MultiFileUpload";
import { useMadeirasParaDof } from "../../hooks/useMadeirasParaDof";
import { useMadeirasWithProductCount } from "../../hooks/useMadeirasWithProductCount";
import { useSuppliers } from "../../hooks/useSuppliers";

interface CreateDofLoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
}

const STEPS = [
  { id: "infogerais", label: "Informações Básicas" },
  { id: "documentos", label: "Documentos (Upload)" },
  { id: "distribuicao", label: "Distribuição de Estoque" },
  { id: "finalizacao", label: "Finalização" }
];

export function CreateDofLoteDialogRefactored({ 
  open, 
  onOpenChange, 
  companyId 
}: CreateDofLoteDialogProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTabInternal] = useState("infogerais");
  const [stockDistribution, setStockDistribution] = useState<StockPieceDistribution[]>([]);
  const [isDistributionValid, setIsDistributionValid] = useState(false);

  const form = useForm<CreateDofLoteFormData>({
    resolver: zodResolver(createDofLoteSchema),
    defaultValues: {
      dof_number: "",
      color_tag: "", 
      species_id: "",
      unit: "m3",
      initial_quantity: 0,
      unit_price: 0,
      total_price: 0,
      entry_date: new Date(),
      notes: "",
      dof_file_url: [],
      nota_fiscal_url: [],
      romaneio_url: [],
    },
  });

  const speciesId = form.watch("species_id");
  const dofNumber = form.watch("dof_number");
  const initialQty = form.watch("initial_quantity");
  const unitPrice = form.watch("unit_price");
  const entryDate = form.watch("entry_date");
  const colorTag = form.watch("color_tag");

  const isGeneralInfoComplete = !!dofNumber && !!entryDate && !!colorTag && !!speciesId && (initialQty > 0) && (unitPrice > 0);
  const isDocumentsComplete = form.watch("dof_file_url").length > 0 && form.watch("nota_fiscal_url").length > 0 && form.watch("romaneio_url").length > 0;
  
  const currentStepIndex = STEPS.findIndex(s => s.id === activeTab);
  const currentStep = currentStepIndex + 1;
  const totalSteps = STEPS.length;

  const { data: species = [] } = useMadeirasParaDof();
  const { data: productCounts } = useMadeirasWithProductCount();
  const { data: suppliers = [] } = useSuppliers(companyId);
  const { data: dofCheck } = useCheckDofExists(dofNumber, companyId, !!dofNumber && dofNumber.length > 3);
  const createMutation = useCreateDofLote(companyId);

  useEffect(() => {
    const total = (initialQty || 0) * (unitPrice || 0);
    form.setValue("total_price", Number(total.toFixed(2)));
  }, [initialQty, unitPrice, form]);

  const clearField = (e: React.MouseEvent, name: unknown) => {
    e.stopPropagation();
    e.preventDefault(); 
    form.setValue(name, "", { shouldValidate: true });
  };

  const setActiveTab = (tab: string) => {
    const targetIndex = STEPS.findIndex(s => s.id === tab);
    const currentIndex = STEPS.findIndex(s => s.id === activeTab);

    // Allow going back always
    if (targetIndex < currentIndex) {
      setActiveTabInternal(tab);
      return;
    }

    // Validate specific targets
    
    // Target: Documentos (Index 1)
    // Strict: Needs all General Info
    if (targetIndex === 1 && !isGeneralInfoComplete) {
      toast.error("Preencha todas as informações básicas (Etapa 1) antes de prosseguir para Documentos.");
      return;
    }

    // Target: Distribuicao (Index 2)
    // Relaxed: Only needs Species ID to start distributing
    if (targetIndex === 2 && !speciesId) {
       toast.error("Selecione a Essência (Madeira) na Etapa 1 para liberar a distribuição.");
       return;
    }

    // Target: Finalizacao (Index 3)
    // Strict: Needs basic info, documents and species. Distribution is OPTIONAL (com aviso de restrição).
    if (targetIndex === 3) {
      if (!isGeneralInfoComplete) {
         toast.error("Complete as informações básicas (Etapa 1) antes de finalizar.");
         return;
      }
      if (!isDocumentsComplete) {
         toast.error("Faça o upload dos documentos obrigatórios (Etapa 2) antes de finalizar.");
         return;
      }
      if (!speciesId) {
         toast.error("Selecione a essência.");
         return;
      }
      if (stockDistribution.length > 0 && !isDistributionValid) {
         toast.error("A distribuição informada está inválida. Ajuste ou remova as peças antes de finalizar.");
         return;
      }
    }

    setActiveTabInternal(tab);
  };

  const nextStep = () => {
    // Custom next logic to flow naturally
    if (currentStep === 1) {
        // If going 1 -> 2 (Documents), check info
        if (isGeneralInfoComplete) setActiveTab("documentos");
        else if (speciesId) {
             // If info incomplete but species selected, maybe suggest distribution? 
             // Or just error standardly.
             // Let's stick to standard flow: 1->2->3->4
             // If user wants to skip, they click the dots.
             toast.error("Preencha todas as informações básicas.");
        } else {
             toast.error("Selecione ao menos a Essência.");
        }
    }
    else if (currentStep === 2) setActiveTab("distribuicao");
    else if (currentStep === 3) setActiveTab("finalizacao");
  };

  const prevStep = () => {
    if (currentStep === 2) setActiveTab("infogerais");
    else if (currentStep === 3) setActiveTab("documentos"); // Or check if we skipped documents?
    else if (currentStep === 4) setActiveTab("distribuicao");
  };

  const onSubmit = async (data: CreateDofLoteFormData) => {
    if (activeTab !== "finalizacao") {
      return;
    }

    if (dofCheck?.exists) {
      toast.error("Este número de DOF já está cadastrado.");
      return;
    }

    if (stockDistribution.length > 0 && !isDistributionValid) {
      toast.error("A distribuição de estoque não é válida.");
      return;
    }

    try {
      await createMutation.mutateAsync({
        ...data,
        stockDistribution: stockDistribution.length > 0 ? stockDistribution : undefined,
      } as unknown);

      if (stockDistribution.length === 0) {
        toast.warning(
          "Carga DOF registrada SEM rastreio. Cadastre as peças depois em 'Peças do Lote' para liberar o saldo por produto.",
          { duration: 7000 }
        );
      } else {
        toast.success("Carga DOF registrada com sucesso!");
      }
      queryClient.invalidateQueries({ queryKey: ["dof-lotes"] });
      onOpenChange(false);
      // Adia reset de estado para após o Radix Dialog desmontar o portal,
      // evitando NotFoundError: removeChild durante a reconciliação.
      setTimeout(() => {
        form.reset();
        setStockDistribution([]);
        setActiveTabInternal("infogerais");
      }, 300);
    } catch (error: unknown) {
      console.error("Erro ao criar DOF:", error);
      toast.error(error.message || "Erro ao registrar carga DOF.");
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1">
        {STEPS.map((step, idx) => {
            // Visual feedback for reachability
            const isReachable = 
                idx < currentStep || // Past/Current
                (idx === 1 && isGeneralInfoComplete) || // Documents reachable if info complete
                (idx === 2 && !!speciesId) || // Distribution reachable if species selected
                (idx === 3 && isGeneralInfoComplete && isDocumentsComplete && !!speciesId); // Finalization

            return (
              <div 
                key={step.id}
                onClick={() => setActiveTab(step.id)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveTab(step.id);
                    }
                }}
                className={cn(
                  "p-2 cursor-pointer group transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-full", // Added padding for larger hit area
                )}
                title={`Ir para ${step.label}`}
                role="button"
                tabIndex={0}
                aria-label={`Ir para etapa ${step.label}`}
                aria-current={currentStepIndex === idx ? 'step' : undefined}
              >
                  <div className={cn(
                      "h-2 rounded-full transition-all duration-300",
                      idx < currentStep 
                        ? "bg-primary w-4 group-hover:bg-primary/80" 
                        : isReachable 
                            ? "bg-muted-foreground/30 w-2 group-hover:bg-primary/50" 
                            : "bg-muted w-2 opacity-50"
                  )} />
              </div>
            );
        })}
      </div>
      <span className="text-xs font-medium text-muted-foreground ml-2">
        Etapa {currentStep} de {totalSteps}: {STEPS[currentStepIndex].label}
      </span>
    </div>
  );

  const renderInfoGerais = () => (
    <div className="space-y-6 animate-in fade-in duration-300">
      <WallSection title="Identificação do Documento">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="dof_number"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-semibold text-sm">Número do DOF <span className="text-destructive">*</span></FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input 
                      placeholder="Ex: 12345/2024" 
                      {...field} 
                      className={dofCheck?.exists ? "border-destructive pr-10" : ""}
                    />
                    {dofCheck?.exists && <AlertCircle className="h-4 w-4 text-destructive absolute right-3 top-3" />}
                  </div>
                </FormControl>
                {dofCheck?.exists && <p className="text-[11px] font-medium text-destructive mt-1">Este DOF já existe</p>}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="entry_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-semibold text-sm">Data de Entrada <span className="text-destructive">*</span></FormLabel>
                <FormControl>
                  <DatePicker 
                    date={field.value} 
                    onDateChange={field.onChange}
                    placeholder="Selecione a data"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="color_tag"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-semibold text-sm">Cor do Lote <span className="text-destructive">*</span></FormLabel>
                <div className="relative">
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="pr-8">
                        <SelectValue placeholder="Selecione uma cor" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {COLOR_TAGS.map((tag) => (
                        <SelectItem key={tag.value} value={tag.value}>
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full" style={{ backgroundColor: tag.color }} />
                            {tag.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {field.value && (
                    <Button
                      type="button" variant="ghost" size="icon"
                      className="absolute right-8 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground hover:bg-transparent"
                      onClick={(e) => clearField(e, 'color_tag')}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="supplier_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-semibold text-sm">Fornecedor</FormLabel>
                <div className="relative">
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="pr-8">
                        <SelectValue placeholder="Selecione o fornecedor" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {suppliers.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name || "Sem nome"}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {field.value && (
                    <Button
                      type="button" variant="ghost" size="icon"
                      className="absolute right-8 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground hover:bg-transparent"
                      onClick={(e) => clearField(e, 'supplier_id')}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </WallSection>

      <WallSection title="Especificação do Material">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="species_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-semibold text-sm">Essência (Madeira) <span className="text-destructive">*</span></FormLabel>
                <div className="relative">
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="pr-8">
                        <SelectValue placeholder="Selecione a essência">
                          {field.value ? species.find(s => s.id === field.value)?.nome_popular : "Selecione a essência"}
                        </SelectValue>
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {species.map((s) => {
                        const count = productCounts?.get(s.id) || 0;
                        return (
                          <SelectItem key={s.id} value={s.id}>
                            <div className="flex items-center justify-between w-full gap-4">
                              <div className="flex flex-col">
                                <span className="uppercase font-medium text-xs">{s.nome_popular || "Sem nome"}</span>
                                {s.nome_cientifico && <span className="text-muted-foreground text-[10px] italic">{s.nome_cientifico}</span>}
                              </div>
                              <Badge variant="secondary" className="text-[9px] h-4 px-1 leading-none shrink-0">{count} {count === 1 ? 'prod' : 'prods'}</Badge>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {field.value && (
                    <Button
                      type="button" variant="ghost" size="icon"
                      className="absolute right-8 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground hover:bg-transparent"
                      onClick={(e) => clearField(e, 'species_id')}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormItem>
            <FormLabel className="font-semibold text-sm">Nome Científico</FormLabel>
            <Input readOnly className="bg-muted italic text-muted-foreground" value={species.find(s => s.id === speciesId)?.nome_cientifico || ""} />
          </FormItem>
        </div>
      </WallSection>

      <WallSection title="Detalhes Quantitativos e Financeiros">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FormField
            control={form.control}
            name="initial_quantity"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-semibold text-sm">Volume do DOF <span className="text-destructive">*</span></FormLabel>
                <div className="relative">
                  <Input type="number" step="0.0001" {...field} value={field.value || ''} placeholder="0,000" onChange={(e) => field.onChange(Number(e.target.value))} className="pr-8" />
                  <span className="absolute right-3 top-2.5 text-sm text-muted-foreground font-medium pointer-events-none">m³</span>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="unit_price"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-semibold text-sm">Preço por m³ <span className="text-destructive">*</span></FormLabel>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-sm text-muted-foreground font-medium pointer-events-none">R$</span>
                  <Input type="number" step="0.01" {...field} value={field.value || ''} placeholder="0,00" onChange={(e) => field.onChange(Number(e.target.value))} className="pl-9" />
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="total_price"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-semibold text-sm">Preço Total</FormLabel>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-sm text-muted-foreground font-medium pointer-events-none">R$</span>
                  <Input type="number" readOnly className="bg-muted font-bold pl-9" {...field} value={field.value || ''} />
                </div>
              </FormItem>
            )}
          />
        </div>
      </WallSection>
    </div>
  );

  const renderDocumentos = () => (
    <div className="space-y-6 animate-in fade-in duration-300">

      <div className="space-y-6">
        <FormField
          control={form.control}
          name="dof_file_url"
          render={({ field }) => <FormItem><MultiFileUpload label="Arquivo DOF" fileType="dof" required value={field.value} onFilesChange={field.onChange} tempDofNumber={dofNumber} /><FormMessage /></FormItem>}
        />
        <FormField
          control={form.control}
          name="nota_fiscal_url"
          render={({ field }) => <FormItem><MultiFileUpload label="Nota Fiscal (NF)" fileType="nota_fiscal" required value={field.value} onFilesChange={field.onChange} tempDofNumber={dofNumber} /><FormMessage /></FormItem>}
        />
        <FormField
          control={form.control}
          name="romaneio_url"
          render={({ field }) => <FormItem><MultiFileUpload label="Romaneio / Packing List" fileType="romaneio" required value={field.value} onFilesChange={field.onChange} tempDofNumber={dofNumber} /><FormMessage /></FormItem>}
        />
      </div>
    </div>
  );

  const renderDistribuicao = () => (
    <div className="h-full flex flex-col p-0 animate-in fade-in duration-300">
      <div className="px-6 pt-4">
        <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-800">
          <AlertCircle className="h-4 w-4 !text-amber-600" />
          <AlertTitle className="font-bold">Distribuição opcional — liberado com restrição de quantidade</AlertTitle>
          <AlertDescription className="text-xs leading-relaxed">
            Você pode <strong>finalizar este DOF sem distribuir as peças agora</strong>. O lote ficará registrado com o volume total,
            porém <strong>sem rastreabilidade individual</strong> e o saldo por produto <strong>só será movimentado</strong> depois
            que as peças forem cadastradas em <em>"Peças do Lote"</em>. Recomendado apenas para registro emergencial — para rastreio
            completo, distribua agora.
          </AlertDescription>
        </Alert>
      </div>
      <StockDistributionSection
        companyId={companyId}
        maxVolume={initialQty || 0}
        madeiraId={speciesId}
        madeiraName={species.find(s => s.id === speciesId)?.nome_popular || null}
        initialData={stockDistribution}
        pricePerCubicMeter={unitPrice || 0}
        onDistributionChange={setStockDistribution}
        onValidationChange={setIsDistributionValid}
        className="flex-1 min-h-0" // Ensure it takes available space and allows internal scrolling
      />
    </div>
  );

  const renderFinalizacao = () => (
    <div className="space-y-6 animate-in fade-in duration-300">
      {stockDistribution.length === 0 && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-800">
          <AlertCircle className="h-4 w-4 !text-amber-600" />
          <AlertTitle className="font-bold">Liberado com restrição de quantidade — sem rastreio</AlertTitle>
          <AlertDescription className="text-xs leading-relaxed">
            Este DOF será salvo <strong>sem distribuição de peças</strong>. O volume total ({(initialQty || 0).toFixed(4)} m³) ficará
            registrado, mas o <strong>saldo por produto não será movimentado</strong> e o lote ficará <strong>sem rastreabilidade
            individual</strong> até que as peças sejam adicionadas em <em>"Peças do Lote"</em>. Para liberar a movimentação por produto,
            volte à etapa anterior e distribua o volume agora.
          </AlertDescription>
        </Alert>
      )}

      <FormField
        control={form.control}
        name="notes"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Observações Adicionais</FormLabel>
            <FormControl>
              <textarea 
                className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                placeholder="Ex redundante: Motorista João, Placa ABC-1234..."
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  return (
    <Form {...form}>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent 
          className="max-w-[95vw] w-full h-[95vh] flex flex-col p-0 gap-0 bg-background overflow-hidden"
          onInteractOutside={(e) => e.preventDefault()}
        >
          {/* Header Principal Standardizado */}
          <PanelHeader
            title="Registrar Nova Carga DOF"
            icon={Plus}
            actions={
              <div className="flex items-center gap-4">
                <div className="hidden md:block">
                  {renderStepIndicator()}
                </div>
                <Button 
                  type="button"
                  variant="ghost" size="icon" onClick={() => onOpenChange(false)}
                  className="h-8 w-8 rounded-full hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            }
          />

          {/* Barra Secundária de Informações Contextuais Standardizada */}
          {currentStep > 1 && (
            <PanelHeader
              className="bg-muted/10 border-t-0"
              actions={
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded bg-primary/10 flex items-center justify-center text-primary font-bold text-xs border border-primary/20">
                      <FileText className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-foreground leading-tight">DOF #{dofNumber}</span>
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <CalendarIcon className="h-2.5 w-2.5" /> 
                        Entrada: {entryDate ? format(entryDate, "dd 'de' MMMM", { locale: ptBR }) : "--"}
                      </span>
                    </div>
                  </div>
                  {colorTag && (
                    <Badge variant="secondary" className="flex items-center gap-1.5 py-0.5 h-6 text-[10px] bg-background border">
                      <div className="h-2 w-2 rounded-full" style={{ backgroundColor: COLOR_TAGS.find(t => t.value === colorTag)?.color }} />
                      Tag {COLOR_TAGS.find(t => t.value === colorTag)?.label}
                    </Badge>
                  )}
                  {initialQty > 0 && (
                    <div className="flex items-center gap-2 bg-background/50 px-3 py-1.5 rounded border border-border/40">
                      <span className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1">
                        <Boxes className="h-3 w-3" /> Volume Total:
                      </span>
                      <span className="text-xs font-bold font-mono">{initialQty.toFixed(4)} m³</span>
                    </div>
                  )}
                </div>
              }
            />
          )}

          {/* Área de Conteúdo - Scrollable */}
          <div className="flex-1 overflow-hidden relative bg-muted/5">
            <div className={cn(
              "absolute inset-0 transition-all duration-300",
              activeTab === "distribuicao" 
                ? "p-0 overflow-hidden flex flex-col" 
                : "p-6 overflow-y-auto custom-scrollbar"
            )}>
              <form 
                id="create-dof-form" 
                onSubmit={form.handleSubmit(onSubmit)}
                className={cn(
                  "relative", 
                  activeTab === "distribuicao" && "h-full flex flex-col"
                )}
              >
                {activeTab === "infogerais" && renderInfoGerais()}
                {activeTab === "documentos" && renderDocumentos()}
                {activeTab === "distribuicao" && renderDistribuicao()}
                {activeTab === "finalizacao" && renderFinalizacao()}
              </form>
            </div>
          </div>

          {/* Footer - Navegação */}
          <div className="px-6 py-4 border-t bg-background grid grid-cols-1 md:grid-cols-12 items-center gap-4 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
            <div className="md:col-span-3 flex justify-start order-2 md:order-1">
              <Button 
                type="button"
                variant="ghost" onClick={() => onOpenChange(false)}
                className="px-4 font-medium text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                Cancelar e Sair
              </Button>
            </div>
            
            <div className="md:col-span-6 flex justify-center order-1 md:order-2">
              {/* Optional: Save Draft button can be added here if needed */}
            </div>

            <div className="md:col-span-3 flex gap-3 justify-end order-3">
              {currentStep > 1 && (
                <Button type="button" variant="ghost" onClick={prevStep} className="hover:bg-muted text-muted-foreground">
                  Voltar
                </Button>
              )}
              
              {currentStep < totalSteps ? (
                <Button 
                  type="button"
                  onClick={nextStep} 
                  className="w-40 shadow-sm font-semibold bg-primary hover:bg-primary/90"
                  disabled={
                    (currentStep === 1 && !isGeneralInfoComplete) ||
                    (currentStep === 2 && !isDocumentsComplete)
                  }
                >
                  Próximo Passo <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  form="create-dof-form"
                  disabled={
                    createMutation.isPending ||
                    !isGeneralInfoComplete ||
                    !isDocumentsComplete ||
                    (stockDistribution.length > 0 && !isDistributionValid)
                  }
                  className={cn(
                    "w-56 shadow-md font-bold text-white gap-2",
                    stockDistribution.length === 0
                      ? "bg-amber-600 hover:bg-amber-700"
                      : "bg-green-600 hover:bg-green-700"
                  )}
                  title={
                    stockDistribution.length === 0
                      ? "Finalizar sem distribuir peças (sem rastreio)"
                      : "Finalizar e registrar com rastreio completo"
                  }
                >
                  {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  {stockDistribution.length === 0 ? "Finalizar sem rastreio" : "Finalizar e Registrar"}
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Form>
  );
}
