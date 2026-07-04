
import React, { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { ModuleRegistry } from "@/core/registry/ModuleRegistry";
import { ModuleConfig } from "@/core/registry/ModuleConfig";
import { Calendar, Check, ChevronLeft, ChevronRight, FilePen, Info, Save, Truck, X } from "lucide-react";
import { Input } from "@/core/ui/library/input";
import { cn } from "@/core/ui/utils";
import { useToast } from "@/core/ui/hooks/useToast";
import { VisuallyHidden } from "@/core/ui/library/visually-hidden";

interface GenericSalesWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: ModuleConfig;
  onFinish: (data: unknown) => void;
  initialData?: unknown;
  onDataChange?: (data: unknown) => void;
  generatedBudgetNumber?: string | number | null;
  onCancel?: (data: unknown) => void;
  onSaveDraft?: (data: unknown) => void;
}

export function GenericSalesWizard({ open, onOpenChange, config, onFinish, initialData, onDataChange, generatedBudgetNumber, onCancel, onSaveDraft }: GenericSalesWizardProps) {
  const { toast } = useToast();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const getInitialQuoteData = React.useCallback(() => initialData || {
      items: [], 
      customer: null, 
      payment: null,
      budget_number: '---', // Will be updated by generatedBudgetNumber
      valid_date: '16/02/2026',
      delivery_date: '24/02/2026'
  }, [initialData]);
  const [quoteData, setQuoteData] = useState<unknown>(getInitialQuoteData);

  React.useEffect(() => {
    if (!open) return;
    setCurrentStepIndex(0);
    setQuoteData(getInitialQuoteData());
  }, [open, getInitialQuoteData]);

  // Sync external budget number
  React.useEffect(() => {
    if (generatedBudgetNumber) {
        setQuoteData(prev => ({ ...prev, budget_number: generatedBudgetNumber }));
    }
  }, [generatedBudgetNumber]);

  // Sync internal state to parent
  React.useEffect(() => {
    if (onDataChange) {
        onDataChange(quoteData);
    }
  }, [quoteData, onDataChange]);

  const steps = config.sales_flow.steps.map(stepConf => {
     const Component = ModuleRegistry.getComponent(stepConf.type);
     return { ...stepConf, component: Component };
  });

  const CurrentStepDef = steps[currentStepIndex];
  const CurrentComponent = CurrentStepDef?.component;

  const handleNext = () => {
      if (currentStepIndex < steps.length - 1) {
          setCurrentStepIndex(prev => prev + 1);
      } else {
          onFinish(quoteData);
      }
  };

  const handleBack = () => {
      if (currentStepIndex > 0) {
          setCurrentStepIndex(prev => prev - 1);
      }
  };

  const updateQuoteData = (key: string, value: unknown) => {
      setQuoteData((prev: unknown) => {
          const newState = { ...prev, [key]: value };
          return newState;
      });
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[100vw] sm:max-w-[95vw] w-full h-[100dvh] sm:h-[95vh] flex flex-col p-0 gap-0 bg-background overflow-hidden border shadow-lg rounded-none sm:rounded-lg">
            <VisuallyHidden>
                <DialogTitle>{config.sales_flow.title}</DialogTitle>
            </VisuallyHidden>
            
            {/* --- PREMIUM HEADER SECTION --- */}
            <div className="flex flex-col border-b shrink-0 bg-background z-10 transition-all duration-300">
                <div className="flex items-center justify-between px-6 py-3">
                    <h2 className="tracking-tight text-xl font-bold text-foreground flex items-center gap-4">
                        <span className="flex items-center gap-2">
                            {config.sales_flow.title}
                            <span className="font-mono text-muted-foreground font-normal ml-2 text-base">#{quoteData.budget_number}</span>
                        </span>
                        <div className="hidden md:block h-6 w-px bg-border mx-2" />
                        <div className="hidden md:block">
                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1">
                                    {steps.map((_, idx) => (
                                        <div 
                                            key={idx} 
                                            className={cn(
                                                "h-2 rounded-full transition-all duration-300",
                                                idx <= currentStepIndex ? "bg-primary w-4" : "bg-muted w-4"
                                            )}
                                            title={`Etapa ${idx + 1}`}
                                        />
                                    ))}
                                </div>
                                <span className="text-xs font-medium text-muted-foreground ml-2">
                                    Etapa {currentStepIndex + 1} de {steps.length}: {CurrentStepDef?.title}
                                </span>
                            </div>
                        </div>
                    </h2>
                    <div className="flex items-center gap-3">
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 rounded-full hover:bg-muted"
                            onClick={() => onOpenChange(false)}
                        >
                            <X className="h-5 w-5" />
                        </Button>
                    </div>
                </div>

                {/* --- INFO BAR (CUSTOMER & DATES) --- */}
                <div className="px-3 sm:px-6 py-2 bg-muted/30 border-t flex flex-col md:flex-row md:items-center md:justify-between gap-2 animate-in slide-in-from-top-2">
                    <div className="flex-1 min-w-0">
                        {quoteData.customer ? (
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center text-primary font-bold text-xs uppercase border border-primary/20">
                                    {quoteData.customer.name?.substring(0, 2) || '??'}
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-xs font-bold text-foreground leading-tight flex items-center gap-2">
                                        {quoteData.customer.name}
                                        <div className="inline-flex items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 text-[9px] h-4 px-1 py-0 font-normal text-muted-foreground"> 
                                            {quoteData.customer.category || 'Cliente'} 
                                        </div>
                                    </span>
                                    <span className="text-[10px] text-muted-foreground flex items-center gap-2">
                                        <Info className="h-3 w-3" /> {quoteData.customer.phone || 'Sem telefone'}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <p className="text-[11px] text-muted-foreground italic flex items-center gap-1.5">
                                <Info className="h-3 w-3" />
                                Preencha os dados para prosseguir com o orçamento.
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 md:flex-shrink-0">
                        <div className="flex items-center gap-2 bg-background/50 px-2 py-1 rounded border border-border/40">
                            <span className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1">
                                <Calendar className="h-3 w-3" /> Válido:
                            </span>
                            <div className="group flex items-center transition-colors duration-200 focus-within:border-primary relative w-[130px] h-6 !bg-transparent !border-none !shadow-none p-0 text-xs focus:ring-0">
                                <Input 
                                    className="flex w-full rounded-md border-input py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:border-primary/40 transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm flex-1 h-9 border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:ring-transparent focus-visible:outline-none px-2" 
                                    placeholder="Data..."
                                    value={quoteData.valid_date}
                                    onChange={(e) => updateQuoteData('valid_date', e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-2 bg-background/50 px-2 py-1 rounded border border-border/40">
                            <span className="text-[10px] uppercase text-muted-foreground font-bold flex items-center gap-1">
                                <Truck className="h-3 w-3" /> Entrega:
                            </span>
                            <div className="group flex items-center transition-colors duration-200 focus-within:border-primary relative w-[130px] h-6 !bg-transparent !border-none !shadow-none p-0 text-xs focus:ring-0">
                                <Input 
                                    className="flex w-full rounded-md border-input py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:border-primary/40 transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm flex-1 h-9 border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:ring-transparent focus-visible:outline-none px-2" 
                                    placeholder="Data..."
                                    value={quoteData.delivery_date}
                                    onChange={(e) => updateQuoteData('delivery_date', e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- MAIN DYNAMIC CONTENT --- */}
            <div className="flex-1 overflow-hidden relative bg-muted/5">
                <div className="absolute inset-0 p-3 sm:p-4 lg:p-6 flex flex-col overflow-hidden">
                    {CurrentComponent ? (
                        <CurrentComponent 
                            data={{ ...quoteData, module_niche: (config as any).module_niche }}
                            onUpdate={(val: unknown) => updateQuoteData(CurrentStepDef.id === 'items' ? 'items' : CurrentStepDef.id, val)}
                            config={{ ...(CurrentStepDef.config || {}), module_niche: (config as any).module_niche }}
                            onItemsChange={(items: unknown[]) => updateQuoteData('items', items)}
                            currentItems={quoteData.items || []}
                        />
                    ) : (
                        <div className="flex items-center justify-center h-full text-red-500">
                            Component "{CurrentStepDef?.type}" not registered.
                        </div>
                    )}
                </div>
            </div>

            {/* --- PREMIUM FOOTER --- */}
            <div className="px-3 sm:px-6 py-2 sm:py-4 border-t bg-background dark:bg-muted/20 grid grid-cols-2 md:grid-cols-12 items-center gap-2 sm:gap-4 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
                <div className="md:col-span-3 flex justify-start order-2 md:order-1 items-center gap-2">
                    <Button 
                        variant="ghost" 
                        className="h-10 sm:h-12 py-2 sm:py-3 px-3 sm:px-4 text-xs sm:text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700 rounded-xl sm:rounded-2xl"
                        onClick={() => {
                            if (onCancel) onCancel(quoteData);
                            else onOpenChange(false);
                        }}
                    >
                        <span className="hidden sm:inline">Cancelar e Sair</span>
                        <span className="sm:hidden">Cancelar</span>
                    </Button>
                </div>

                <div className="col-span-2 md:col-span-6 flex justify-center order-3 md:order-2 w-full">
                    <Button 
                        variant="outline" 
                        className="h-9 sm:h-12 px-3 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm border-primary/30 text-primary hover:bg-primary/5 gap-2 rounded-xl sm:rounded-2xl"
                        onClick={() => {
                            if (onSaveDraft) onSaveDraft(quoteData);
                            else toast({ title: "Rascunho salvo!" });
                        }}
                    >
                        <FilePen className="w-3.5 h-3.5" />
                        Salvar Rascunho
                    </Button>
                </div>

                <div className="md:col-span-3 flex gap-2 sm:gap-3 justify-end order-1 md:order-3">
                    {currentStepIndex > 0 && (
                        <Button variant="outline" className="h-10 sm:h-12 px-3 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm hover:bg-muted text-muted-foreground rounded-xl sm:rounded-2xl" onClick={handleBack}>
                            <ChevronLeft className="h-4 w-4 sm:mr-1" /> <span className="hidden sm:inline">Voltar</span>
                        </Button>
                    )}
                    <Button 
                        className={cn(
                            "h-10 sm:h-12 px-3 sm:px-6 py-2 sm:py-3 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm transition-all duration-300 shadow-md",
                            currentStepIndex === steps.length - 1 
                                ? "bg-green-600 hover:bg-green-700 text-white w-auto sm:w-48 gap-2" 
                                : "bg-gradient-to-r from-primary to-primary-gradient text-white hover:from-primary/90 hover:shadow-lg w-auto sm:w-32"
                        )}
                        onClick={handleNext}
                    >
                        {currentStepIndex === steps.length - 1 ? (
                            <>
                                <Check className="h-4 w-4" />
                                Concluir Orçamento
                            </>
                        ) : (
                            <>
                                Próximo
                                <ChevronRight className="h-4 w-4 ml-1" />
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </DialogContent>
    </Dialog>
  );
}
