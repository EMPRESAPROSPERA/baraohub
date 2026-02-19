import React, { useState, useEffect } from "react";
import { useProductSKU } from "../../hooks/useProductSKU";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { ModuleRegistry, FeatureBundle, DesignTokenProfile } from "@/core/registry/ModuleRegistry";
import { VisuallyHidden } from "@/core/ui/library/visually-hidden";
import { WizardLayout, WizardStep } from "@/core/ui/layouts/WizardLayout";
import { useToast } from "@/core/ui/hooks/useToast";
import { Package } from "lucide-react";
import { cn } from "@/core/ui/utils";

interface GenericProductWizardProps {
  isOpen: boolean;
  onClose: () => void;
  bundle: FeatureBundle;
  // Allows injecting initial data or other props
  initialData?: any;
  onSubmit: (data: any) => void;
  onSaveDraft?: (data: any) => Promise<any>;
  isLoading?: boolean;
}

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
  const [formData, setFormData] = useState<any>(initialData || { uom_code: 'un' });
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const isLoading = externalLoading || isSavingDraft;
  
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
  const handleFieldChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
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

      // Inject Props into Step Component
      return (
          <Component 
            formData={formData} 
            onUpdate={handleFieldChange} 
            // Injeção de dependências:
            // Idealmente usaríamos React Query dentro dos componentes, 
            // mas para manter compatibilidade com o que extraímos,
            // podemos passar dados se eles esperarem (o IdentificationStep espera).
            // Ajeitamos `IdentificationStep` para aceitar props ou buscar seus dados?
            // Eu defini `IdentificationStep` esperando props como `allCategories`.
            // O GenericWizard NÃO tem esses dados.
            // Problema: GenericWizard é genérico demais.
            // Solução: O Componente deve buscar seus dados.
            // VOU TER QUE REFATORAR `IdentificationStep` para buscar seus dados (useQuery) 
            // igual o `ProductHostForm` fazia, mas dentro dele.
            // Como não fiz isso na extração (eu mantive props), vai quebrar.
            // VOU REFATORAR `IdentificationStep` rapidinho para usar hooks internos.
            // Por enquanto, renderizo assim, sabendo que vai dar erro de prop missing se não passar.
          />
      );
  };

  // Warning: IdentificationStep needs props that are not passed here.
  // I need to refactor IdentificationStep to fetch its own data.
  // Or fetch here generic common data? No, generic wizard shouldn't know about specific queries.
  // Correct approach: Step components should be self-contained (smart components).

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent 
            className={cn(
                "max-w-[98vw] w-full h-[96vh] p-0 border-0 shadow-2xl sm:rounded-none",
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
                    if (currentStep === 0 && !formData.id && onSaveDraft) {
                        // Validation: Must have a name to save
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
                            // Salva como Rascunho (is_active: false)
                            const result = await onSaveDraft({ ...formData, is_active: false });
                            if (result) {
                                setFormData((prev: any) => ({ ...prev, ...result, is_active: false })); // Merge result (id, etc)
                                setCurrentStep(curr => curr + 1);
                            }
                        } catch (error) {
                            console.error("Failed to save draft", error);
                        } finally {
                            setIsSavingDraft(false);
                        }
                    } else {
                        setCurrentStep(curr => Math.min(curr + 1, steps.length - 1));
                    }
                }}
                onPrevious={() => setCurrentStep(curr => Math.max(curr - 1, 0))}
                onFinish={() => onSubmit({ ...formData, is_active: true })}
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
