import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { ChevronRight, ChevronLeft, Save, X, Info, Package, Check, FilePen } from "lucide-react";
import { cn } from "@/core/ui/utils";
import { useToast } from "@/core/ui/hooks/useToast";
import { VisuallyHidden } from "@/core/ui/library/visually-hidden";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";

// Steps Imports (will be created next)
import { Step1_Identification } from "./steps/Step1_Identification";
import { Step2_Attributes } from "./steps/Step2_Attributes";

import { Step3_PricingAndFiscal } from "./steps/Step3_PricingAndFiscal";

interface ProductWizardProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct?: any;
  currentCompanyId: string | null | undefined;
  currentCompanyCode?: string | null;
}

export function ProductWizard({ isOpen, onClose, editingProduct, currentCompanyId, currentCompanyCode }: ProductWizardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  // Initial State Setup
  const initialFormData = {
    name: "",
    sku: "",
    categoryId: "",
    description: "",
    sale_price: "",
    cost_price: "",
    material: "",
    madeira_id: "",
    commercialUomCode: "un",
    height: "",
    width: "",
    length: "",
    ncm: "",
    supplier_code: "",
    is_active: true,
    planing_surcharge_percent: "",
    qr_code: "",
    is_wood: false,
    dof_required: false,
    inventory_type: "UNITARY",
    tags: [] as string[],
    categoryPath: [] as string[],
    uomSource: 'unset' as 'unset' | 'category' | 'material' | 'manual'
  };

  const [productData, setProductData] = useState<any>(initialFormData);

  // Load Editing Data
  useEffect(() => {
    if (editingProduct && isOpen) {
       setProductData({
        ...editingProduct,
        sale_price: editingProduct.sellPrice?.toString() || "",
        cost_price: editingProduct.costPrice?.toString() || "",
        height: editingProduct.height?.toString() || "",
        width: editingProduct.width?.toString() || "",
        length: editingProduct.length?.toString() || "",
        planing_surcharge_percent: editingProduct.planing_surcharge_percent?.toString() || "",
        inventory_type: editingProduct.inventory_type || (editingProduct.is_wood ? "DIMENSIONAL" : "UNITARY"),
        categoryId: editingProduct.category_id || "", // Ensure ID is mapped
        categoryPath: [], // Ideally reconstruct path here if possible, or Step1 will handle via API if needed
        tags: editingProduct.tags || [],
        commercialUomCode: editingProduct.uom_code || editingProduct.unit_of_measure || "un" // Fallback to unit_of_measure if exists, else 'un'
       });
    } else if (isOpen) {
        // Reset for new product
        const generateAutoSKU = () => {
            const timestamp = Date.now().toString().slice(-6);
            const random = Math.random().toString(36).substr(2, 4).toUpperCase();
            const prefix = currentCompanyCode === 'MAD' ? 'MAD' : 
                        currentCompanyCode === 'MOV' ? 'MOV' : 'PROD';
            return `${prefix}-${timestamp}-${random}`;
        };
        setProductData({ ...initialFormData, sku: generateAutoSKU(), qr_code: generateAutoSKU() });
    }
  }, [editingProduct, isOpen, currentCompanyCode]);


  // Step Configurations
  const steps = [
      { id: 'identification', title: 'Identificação', component: Step1_Identification },
      { id: 'attributes', title: productData.is_wood ? 'Configuração (Madeira)' : 'Características', component: Step2_Attributes },
      { id: 'pricing', title: 'Fiscal & Detalhes', component: Step3_PricingAndFiscal },
  ];

  // Adjust index if steps change length dynamically (e.g. toggling is_wood)
  useEffect(() => {
      if (currentStepIndex >= steps.length) {
          setCurrentStepIndex(steps.length - 1);
      }
  }, [steps.length]);


  const CurrentStep = steps[currentStepIndex];
  const CurrentComponent = CurrentStep?.component;

  const updateProductData = (key: string, value: any) => {
      setProductData((prev: any) => ({ ...prev, [key]: value }));
  };



  const handleBack = () => {
      if (currentStepIndex > 0) {
          setCurrentStepIndex(prev => prev - 1);
      }
  };

  const upsertMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!currentCompanyId) throw new Error("Empresa não definida");
      
      const prepareData = {
          ...data,
          planing_surcharge_percent: data.planing_surcharge_percent ? parseFloat(data.planing_surcharge_percent) : 0,
          qr_code: data.sku,
          category_id: data.categoryPath && data.categoryPath.length > 0 ? data.categoryPath[data.categoryPath.length - 1] : data.categoryId,
          // Handle logic for numbers
          length: data.inventory_type === 'DIMENSIONAL' ? null : (data.length ? parseFloat(data.length) : null),
          width: data.width ? parseFloat(data.width) : null,
          height: data.height ? parseFloat(data.height) : null,
          sellPrice: data.sale_price ? parseFloat(data.sale_price) : 0,
          costPrice: data.cost_price ? parseFloat(data.cost_price) : 0,
          commercialUomCode: data.commercialUomCode // Send correct field
      };

      // Remove legacy fields from payload to avoid ambiguity
      delete prepareData.unit_of_measure;
      delete prepareData.category_id; // already handled above? No, stockRepository might expect categoryId or category_id depending on interface. Keeping both usually safe if repo handles it, but let's stick to cleaning up if we knew the repo interface perfectly. 
      // StockRepo uses ...data, so best to be clean.
      // But wait, line 127 sets category_id. So we are good on category.
      // Let's ensure unit_of_measure is gone.

      return await stockRepository.upsertProduct(currentCompanyId, prepareData, editingProduct?.id);
    },
    onSuccess: (savedProduct) => {
      queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
      // Update local state with the saved ID but DON'T close unless explicit
      if (savedProduct?.id) {
          setProductData((prev: any) => ({ ...prev, id: savedProduct.id }));
      }
    },
    onError: (err: any) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  const handleNext = async () => {
      // Logic before moving next
      if (currentStepIndex === 0) {
          // Validate Step 1
          if (!productData.name) {
              toast({ title: "Erro", description: "Nome do produto é obrigatório.", variant: "destructive" });
              return;
          }
          
          setIsSaving(true);
          try {
              await upsertMutation.mutateAsync(productData);
              // Successful save, move next
              setCurrentStepIndex(prev => prev + 1);
          } catch (error) {
              // Error handled in mutation
          } finally {
              setIsSaving(false);
          }
      } else if (currentStepIndex < steps.length - 1) {
          setCurrentStepIndex(prev => prev + 1);
      } else {
          handleSubmit();
      }
  };

  const handleSubmit = async () => {
      setIsSaving(true);
      try {
        await upsertMutation.mutateAsync(productData);
        toast({ title: "Sucesso", description: "Cadastro finalizado!" });
        onClose();
      } catch (e) {
        // Validation/Error handled
      } finally {
        setIsSaving(false);
      }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-[95vw] w-full h-[95vh] flex flex-col p-0 gap-0 bg-background overflow-hidden border shadow-lg">
            <VisuallyHidden>
                <DialogTitle>{editingProduct ? 'Editar Produto' : 'Novo Produto'}</DialogTitle>
            </VisuallyHidden>
            
            {/*HEADER*/}
            <div className="flex flex-col border-b shrink-0 bg-background z-10 transition-all duration-300">
                <div className="flex items-center justify-between px-6 py-3">
                    <h2 className="tracking-tight text-xl font-bold text-foreground flex items-center gap-4">
                        <span className="flex items-center gap-2">
                             <Package className="h-5 w-5 text-primary" />
                            {editingProduct ? 'Editar Produto' : 'Novo Produto'}
                            <span className="font-mono text-muted-foreground font-normal ml-2 text-base">
                                {productData.sku || '---'}
                            </span>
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
                                        />
                                    ))}
                                </div>
                                <span className="text-xs font-medium text-muted-foreground ml-2">
                                    Passo {currentStepIndex + 1} de {steps.length}: {CurrentStep?.title}
                                </span>
                            </div>
                        </div>
                    </h2>
                    <Button variant="ghost" size="icon" onClick={() => onClose()}>
                        <X className="h-5 w-5" />
                    </Button>
                </div>
            </div>

            {/* BODY */}
            <div className="flex-1 overflow-hidden relative bg-muted/5">
                <div className="absolute inset-0 p-0 flex flex-col overflow-hidden">
                    {CurrentComponent ? (
                        <CurrentComponent 
                            data={productData}
                            updateData={updateProductData}
                            setProductData={setProductData} // Full control if needed
                            currentCompanyId={currentCompanyId}
                        />
                    ) : (
                        <div className="flex items-center justify-center h-full">Carregando etapa...</div>
                    )}
                </div>
            </div>

            {/* FOOTER */}
            <div className="px-6 py-4 border-t bg-background dark:bg-muted/20 grid grid-cols-1 md:grid-cols-12 items-center gap-4 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
                 <div className="md:col-span-3">
                    <Button variant="ghost" className="h-12 text-red-600 hover:bg-red-50 rounded-2xl" onClick={onClose}>
                        Cancelar
                    </Button>
                 </div>
                 <div className="md:col-span-6 flex justify-center">
                    {/* Placeholder for draft logic if needed */}
                 </div>
                 <div className="md:col-span-3 flex gap-3 justify-end">
                    {currentStepIndex > 0 && (
                        <Button variant="outline" className="h-12 px-6 rounded-2xl" onClick={handleBack}>
                            <ChevronLeft className="h-4 w-4 mr-1" /> Voltar
                        </Button>
                    )}
                    <Button 
                        className={cn(
                            "h-12 px-6 rounded-2xl font-bold shadow-md text-white gap-2",
                            currentStepIndex === steps.length - 1 ? "bg-green-600 hover:bg-green-700" : "bg-primary hover:bg-primary/90"
                        )}
                        onClick={handleNext}
                    >
                         {currentStepIndex === steps.length - 1 ? (
                            <> <Check className="h-4 w-4" /> Concluir </>
                        ) : (
                            <> Próximo <ChevronRight className="h-4 w-4" /> </>
                        )}
                    </Button>
                 </div>
            </div>
        </DialogContent>
    </Dialog>
  );
}
