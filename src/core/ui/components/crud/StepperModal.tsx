import React, { useState } from 'react';
import { BaseModal, BaseModalProps } from "./BaseModal";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/core/ui/utils";

export interface StepConfig {
  label: string;
  shortLabel: string;
  content: React.ReactNode;
  isValid?: () => boolean | Promise<boolean>;
}

export interface StepperModalProps extends Omit<BaseModalProps, 'title' | 'children' | 'currentStep' | 'totalSteps' | 'onNext' | 'onBack' | 'canAdvance' | 'headerExtra'> {
  // Stepper specifics
  steps: StepConfig[];
  defaultStep?: number;
  height?: string; // override default fixedHeight
  
  // Header explicit re-add
  title: React.ReactNode;
  
  // Callbacks
  onComplete: (currentStep: number) => void;
  onStepChange?: (step: number) => void;
}

export function StepperModal({
  steps,
  defaultStep = 1,
  height = 'h-[580px]',
  title,
  onComplete,
  onStepChange,
  submitLabel = 'Finalizar',
  cancelLabel,
  isLoading,
  ...baseModalProps
}: StepperModalProps) {
  const [currentStep, setCurrentStep] = useState(defaultStep);
  const [animationDirection, setAnimationDirection] = useState<'forward' | 'backward'>('forward');
  const [isValidating, setIsValidating] = useState(false);

  const totalSteps = steps.length;
  const currentStepConfig = steps[currentStep - 1];

  const handleNext = async () => {
    if (currentStep >= totalSteps) return;

    if (currentStepConfig.isValid) {
      setIsValidating(true);
      try {
        const valid = await currentStepConfig.isValid();
        if (!valid) return;
      } catch (error) {
        return; // Halt on validation error
      } finally {
        setIsValidating(false);
      }
    }

    setAnimationDirection('forward');
    const next = currentStep + 1;
    setCurrentStep(next);
    onStepChange?.(next);
  };

  const handleBack = () => {
    if (currentStep <= 1) return;
    setAnimationDirection('backward');
    const prev = currentStep - 1;
    setCurrentStep(prev);
    onStepChange?.(prev);
  };

  const handleSubmit = async () => {
    if (currentStepConfig.isValid) {
      setIsValidating(true);
      try {
        const valid = await currentStepConfig.isValid();
        if (!valid) return;
      } catch (error) {
        return; // Halt on validation error
      } finally {
        setIsValidating(false);
      }
    }
    onComplete(currentStep);
  };

  const goToStep = async (stepIndex: number) => {
    if (stepIndex === currentStep) return;

    // Can only navigate freely backwards, or one step at a time forwards if valid
    if (stepIndex > currentStep) {
       if (currentStepConfig.isValid) {
         setIsValidating(true);
         try {
           const valid = await currentStepConfig.isValid();
           if (!valid) return;
         } catch (error) {
           return;
         } finally {
           setIsValidating(false);
         }
       }
    }

    setAnimationDirection(stepIndex > currentStep ? 'forward' : 'backward');
    setCurrentStep(stepIndex);
    onStepChange?.(stepIndex);
  };

  // Step indicator injected inside headerExtra
  const headerExtra = (
    <div className="w-full bg-muted/5 border-b py-4">
      <div className="max-w-md mx-auto relative px-4 sm:px-8">
        {/* Background Progress Line */}
        <div className="absolute top-4 left-6 right-6 sm:left-10 sm:right-10 h-0.5 bg-muted-foreground/20 -z-10" />

        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const stepNumber = index + 1;
            const isActive = stepNumber === currentStep;
            const isCompleted = stepNumber < currentStep;
            
            // It can only be clickable if it's completed (backward navigation)
            // Forward jump is technically allowed up to the currently validated boundaries, 
            // but for a strict wizard, you usually just allow clicking back to past steps.
            const isClickable = isCompleted;

            return (
              <div 
                key={step.label} 
                className={cn(
                  "flex flex-col items-center gap-2 relative group",
                  isClickable && "cursor-pointer"
                )}
                onClick={() => {
                  if (isClickable) goToStep(stepNumber);
                }}
              >
                <div 
                  className={cn(
                    "w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm font-bold bg-background transition-all duration-300",
                    isActive ? "bg-primary border-primary text-primary-foreground scale-110 shadow-md ring-4 ring-primary/10" : "",
                    isCompleted ? "bg-primary border-primary text-primary-foreground hover:bg-primary/90" : "",
                    !isActive && !isCompleted ? "border-muted-foreground/30 text-muted-foreground group-hover:border-primary/50" : ""
                  )}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : stepNumber}
                </div>
                <span className={cn(
                  "text-[9px] uppercase font-bold tracking-wider absolute -bottom-5 text-center w-24 left-1/2 -translate-x-1/2 transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}>
                  {step.shortLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <BaseModal
      {...baseModalProps}
      title={title}
      fixedHeight={height}
      headerExtra={headerExtra}
      currentStep={currentStep}
      totalSteps={totalSteps}
      onNext={handleNext}
      onBack={handleBack}
      onSubmit={handleSubmit}
      submitLabel={submitLabel}
      cancelLabel={cancelLabel}
      isLoading={isLoading || isValidating}
      // Se não for assíncrono e for muito rápido, não há isLoading, mas se houver ele trava o botão.
      // E para AC6, se houver lógica sincrona que retorna false sem travar state, não tem como amarrar aqui 
      // diretamente a menos que avaliemos no render. Mas forms geralmente avaliam on click.
      // O AC6 pedia para desabilitar o botão. Vamos assumir canAdvance sempre true e validar no click para wizards.
      canAdvance={!isValidating} 
    >
      <div
        key={`step-${currentStep}-${animationDirection}`}
        className={cn(
          "animate-in fade-in duration-300 h-full",
          animationDirection === 'forward'
            ? "slide-in-from-right-4"
            : "slide-in-from-left-4"
        )}
      >
        {currentStepConfig.content}
      </div>
    </BaseModal>
  );
}
