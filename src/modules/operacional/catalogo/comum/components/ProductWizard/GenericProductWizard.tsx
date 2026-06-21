import React, { useEffect, useState } from "react";
import { useProductSKU } from "../../hooks/useProductSKU";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/core/ui/library/dialog";
import { DesignTokenProfile, FeatureBundle, ModuleRegistry } from "@/core/registry/ModuleRegistry";
import { VisuallyHidden } from "@/core/ui/library/visually-hidden";
import { WizardLayout, WizardStep } from "@/core/ui/layouts/WizardLayout";
import { useToast } from "@/core/ui/hooks/useToast";
import { Package } from "lucide-react";
import { cn } from "@/core/ui/utils";
import {
  formatProductRegistrationErrors,
  validateMadeirasProductRegistration,
} from "@/modules/operacional/catalogo/nicho/madereira/utils/productRegistrationValidation";

interface GenericProductWizardProps {
  isOpen: boolean;
  onClose: () => void;
  bundle: FeatureBundle;
  // Allows injecting initial data or other props
  initialData?: unknown;
  onSubmit: (data: unknown) => void;
  onSaveDraft?: (data: unknown) => Promise<unknown>;
  isLoading?: boolean;
}

const getInitialFormData = (initialData?: unknown): Record<string, unknown> => {
  if (!initialData || typeof initialData !== 'object') {
    return { uom_code: 'un' };
  }

  const normalized = { ...(initialData as Record<string, unknown>) };
  const categoryIds = normalized.categoryIds;
  const categoryId = normalized.category_id;

  if (
    (!Array.isArray(categoryIds) || categoryIds.length === 0) &&
    typeof categoryId === 'string' &&
    categoryId.trim() !== ''
  ) {
    normalized.categoryIds = [categoryId];
  }

  return normalized;
};

export const GenericProductWizard = ({ 
    isOpen, 
    onClose, 
    bundle, 
    initialData, 
    onSubmit,
    onSaveDraft,
    isLoading: externalLoading 
}: GenericProductWizardProps) => {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<Record<string, unknown>>(() => getInitialFormData(initialData));
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const isLoading = externalLoading || isSavingDraft;

  // Sync initialData → formData when dialog opens or initialData changes
  useEffect(() => {
    if (isOpen) {
      setFormData(getInitialFormData(initialData));
      setCurrentStep(0);
    }
  }, [isOpen, initialData]);
  
  // Load Design Profile
  const [designProfile, setDesignProfile] = useState<DesignTokenProfile | undefined>(undefined);
  
  useEffect(() => {
    if (bundle.designProfileId) {
        const profile = ModuleRegistry.getDesignProfile(bundle.designProfileId);
        setDesignProfile(profile);
    }
  }, [bundle.designProfileId]);

  // SKU Generation (Auto)
  const isEditing = !!initialData?.id;
  useProductSKU({ formData, setFormData, enabled: !isEditing });

  // Handle Form Data Changes
  const handleFieldChange = (field: string, value: unknown) => {
    setFormData((prev: unknown) => ({ ...prev, [field]: value }));
  };

  const [steps, setSteps] = useState<WizardStep[]>([]);
  const [activeComponentId, setActiveComponentId] = useState<string | null>(null);

  // Build Steps from Bundle Features
  useEffect(() => {
      // 1. Get enabled features
      const enabledFeatures = Object.entries(bundle.features)
        .filter(([_, enabled]) => enabled === true)
        .map(([id]) => id);

      // 2. Resolve features from Registry
      const resolvedSteps: WizardStep[] = [];
      
      // We need to maintain a semblance of order. 
      // Since map iteration order is not guaranteed but usually follows definition,
      // and we defined them in order in the bundle, we hope for the best.
      // Better way: Filter keys based on known step prefixes or expect a specific config.
      // For now, simple iteration.
      
      enabledFeatures.forEach(id => {
          const feature = ModuleRegistry.getFeature(id);
          if (feature && feature.type === 'component') {
              resolvedSteps.push({
                  id: feature.id,
                  title: feature.name,
                  icon: feature.defaultConfig?.icon || Package
              });
          }
      });
      
      setSteps(resolvedSteps);
  }, [bundle]);

  // Update Active Component ID when step changes
  useEffect(() => {
      if (steps.length > 0 && steps[currentStep]) {
          setActiveComponentId(steps[currentStep].id);
      }
  }, [currentStep, steps]);

  // Render Function for Current Step
  const renderCurrentStep = () => {
      if (!activeComponentId) return null;
      const Component = ModuleRegistry.getComponent(activeComponentId);
      
      if (!Component) return <div className="p-4 text-red-500">Componente não encontrado: {activeComponentId}</div>;

      // Inject canonical StepProps into Step Component
      return (
          <Component
            data={formData}
            onChange={handleFieldChange}
          />
      );
  };


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent 
            className={cn(
                "max-w-[98vw] w-full max-h-[96vh] h-[96vh] p-0 border-0 shadow-2xl overflow-hidden flex flex-col rounded-2xl",
                // Apply Design Tokens to Container
                designProfile?.tokens.radius, 
                designProfile?.tokens.shadow,
                designProfile?.tokens.border
            )}
        >
            <VisuallyHidden>
                <DialogTitle>Assistente de Produto</DialogTitle>
                <DialogDescription>
                    Assistente para criação e edição de produtos.
                </DialogDescription>
            </VisuallyHidden>

            <WizardLayout
                title={formData.id ? "Editar Produto" : "Novo Produto - Cadastro"}
                sku={formData.sku_readable}
                headerIcon={Package}
                steps={steps}
                currentStep={currentStep}
                onCancel={onClose}
                onStepClick={(step) => {
                    // Prevent skipping if no ID (force sequential flow for new products)
                    if (!formData.id && step > 0 && currentStep === 0) {
                        toast({ title: "Aviso", description: "Complete a identificação primeiro." });
                        return;
                    }
                    setCurrentStep(step);
                }}
                onNext={async () => {
                    // Auto-save Draft on First Step for New Products
                    // Required: Variations step needs a real product ID in the database
                    if (currentStep === 0 && !formData.id && onSaveDraft) {
                        if (!formData.name || formData.name.trim().length < 3) {
                             toast({ 
                                 title: "Nome Obrigatório", 
                                 description: "Informe um nome válido para o produto para continuar.",
                                 variant: "destructive"
                             });
                             return;
                        }

                        setIsSavingDraft(true);
                        try {
                            const cleanData = { ...formData, status: 'draft' };
                            if (cleanData.measurements) {
                                cleanData.measurements = cleanData.measurements
                                    .filter((m: unknown) => m.uomCode && m.uomCode.trim() !== '')
                                    .map((m: unknown) => {
                                        const isValidUUID = m.schemaId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(m.schemaId);
                                        return {
                                            ...m,
                                            schemaId: isValidUUID ? m.schemaId : undefined,
                                        };
                                    });
                            }
                            const result = await onSaveDraft(cleanData);
                            if (result) {
                                setFormData((prev: unknown) => ({ ...prev, ...result }));
                                setCurrentStep(curr => curr + 1);
                            }
                        } catch (error) {
                            console.error("Failed to save draft", error);
                            toast({ title: "Erro", description: "Falha ao salvar rascunho. Tente novamente.", variant: "destructive" });
                        } finally {
                            setIsSavingDraft(false);
                        }
                    } else {
                        setCurrentStep(curr => Math.min(curr + 1, steps.length - 1));
                    }
                }}
                onPrevious={() => setCurrentStep(curr => Math.max(curr - 1, 0))}
                onFinish={() => {
                    // Guarda DOF (Madeiras): se exige DOF, a essência (species_id) é obrigatória.
                    // No-op para Móveis (dof_required nunca é true).
                    if (formData.dof_required && !formData.species_id && !formData.madeira_id) {
                        toast({
                            title: "Essência obrigatória",
                            description: "Produtos com DOF exigem a seleção da essência (madeira). Volte para a Etapa 1 e selecione.",
                            variant: "destructive",
                        });
                        return;
                    }
                    if (formData.measurements && formData.measurements.length > 0) {
                        const missingUom = formData.measurements.find((m: unknown) => !m.uomCode || m.uomCode.trim() === '');
                        const hasCanonicalUnit = typeof formData.uom_code === 'string' && formData.uom_code.trim() !== '';
                        // Não bloquear se for madeira, nem se o produto comum já possui unidade canônica.
                        if (missingUom && !formData.is_wood && !hasCanonicalUnit) {
                            toast({
                                title: "Unidade Obrigatória",
                                description: `A unidade de medida da métrica de ${missingUom.role === 'STOCK' ? 'ESTOQUE' : missingUom.role === 'PRICING' ? 'VENDA' : 'LOGÍSTICA'} não pode ficar vazia. Verifique a aba Unidades e Medidas.`,
                                variant: "destructive"
                            });
                            return;
                        }
                    }
                    // Final submission: set status to published
                    const submitData = { ...formData, status: 'published' };
                    if (submitData.measurements) {
                        submitData.measurements = submitData.measurements
                            .filter((m: unknown) => m.uomCode && m.uomCode.trim() !== '')
                            .map((m: unknown) => {
                                const isValidUUID = m.schemaId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(m.schemaId);
                                return {
                                    ...m,
                                    schemaId: isValidUUID ? m.schemaId : undefined,
                                };
                            });
                    }
                    const madeirasValidation = validateMadeirasProductRegistration(submitData, {
                        hubCompanyId: submitData.hub_company_id,
                        companyCode: submitData.company_code,
                    });
                    if (!madeirasValidation.canPublish) {
                        toast({
                            title: "Cadastro bloqueado",
                            description: formatProductRegistrationErrors(madeirasValidation.errors),
                            variant: "destructive",
                        });
                        return;
                    }
                    onSubmit(submitData);
                }}
                isFirstStep={currentStep === 0}
                isLastStep={currentStep === steps.length - 1}
                isLoading={isLoading}
            >
            {renderCurrentStep()}
            </WizardLayout>
      </DialogContent>
    </Dialog>
  );
};
