import React from 'react';
import { DialogFooter } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Loader2 } from "lucide-react";

export interface ModalFooterProps {
  onCancel: () => void;
  onSubmit?: () => void;
  isLoading?: boolean;
  submitLabel?: React.ReactNode;
  cancelLabel?: React.ReactNode;
  
  // Stepper props
  currentStep?: number;
  totalSteps?: number;
  onNext?: () => void;
  onBack?: () => void;
  canAdvance?: boolean;
}

export function ModalFooter({
  onCancel,
  onSubmit,
  isLoading,
  submitLabel = 'Salvar',
  cancelLabel = 'Cancelar',
  currentStep,
  totalSteps,
  onNext,
  onBack,
  canAdvance = true
}: ModalFooterProps) {
  const isStepper = currentStep !== undefined && totalSteps !== undefined;
  
  if (isStepper) {
    const isLastStep = currentStep === totalSteps;
    const isFirstStep = currentStep === 1;

    return (
      <DialogFooter className="border-t p-4 bg-muted/5 space-x-2">
        {isFirstStep ? (
          <Button type="button" variant="ghost" onClick={onCancel}>{cancelLabel}</Button>
        ) : (
          <Button type="button" variant="ghost" onClick={isLastStep ? onCancel : onBack}>Voltar</Button>
        )}
        {!isLastStep ? (
          <Button type="button" onClick={onNext} disabled={!canAdvance}>Próximo</Button>
        ) : (
          <Button type="button" onClick={onSubmit} disabled={isLoading || !canAdvance}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitLabel}
          </Button>
        )}
      </DialogFooter>
    );
  }

  // Simple Footer
  return (
    <DialogFooter className="border-t p-4 bg-muted/5 space-x-2">
      <Button type="button" variant="ghost" onClick={onCancel}>{cancelLabel}</Button>
      {onSubmit && (
        <Button type="button" onClick={onSubmit} disabled={isLoading || !canAdvance}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {submitLabel}
        </Button>
      )}
    </DialogFooter>
  );
}
