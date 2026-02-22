import React from 'react';
import { Dialog, DialogContent } from "@/core/ui/library/dialog";
import { ModalHeader, ModalHeaderProps } from "../modals/ModalHeader";
import { ModalFooter, ModalFooterProps } from "../modals/ModalFooter";
import { MODAL_SIZES } from "@/core/ui/design-tokens";
import { cn } from "@/core/ui/utils";

/**
 * BaseModal — Container universal de modal que integra Header, Footer e body padronizados.
 *
 * @example Simple create/edit:
 * <BaseModal
 *   open={open}
 *   onOpenChange={onOpenChange}
 *   size="sm"
 *   title="Novo Material"
 *   mode="create"
 *   onCancel={onClose}
 *   onSubmit={handleSubmit}
 *   isLoading={isPending}
 * >
 *   <MaterialForm data={formData} onChange={setFormData} />
 * </BaseModal>
 *
 * @example With fixed height (stepper):
 * <BaseModal
 *   open={open}
 *   onOpenChange={onOpenChange}
 *   size="md"
 *   fixedHeight="h-[580px]"
 *   title="Novo Schema"
 *   mode="create"
 *   onCancel={onClose}
 *   onSubmit={handleSubmit}
 *   currentStep={step}
 *   totalSteps={4}
 *   onNext={nextStep}
 *   onBack={prevStep}
 *   canAdvance={!!formData.name}
 * >
 *   {stepContent}
 * </BaseModal>
 */
export interface BaseModalProps extends Omit<ModalHeaderProps, 'title'>, Omit<ModalFooterProps, 'onCancel'> {
  // Container
  open: boolean;
  onOpenChange: (open: boolean) => void;
  size?: keyof typeof MODAL_SIZES;
  fixedHeight?: string;
  scrollable?: boolean;
  footerless?: boolean;
  
  // Header Extra Slot
  headerExtra?: React.ReactNode;

  // Header Explicit overrides (as title is required in ModalHeader but we want to specify it properly)
  title: React.ReactNode;
  
  // Footer Explicit overrides
  onCancel: () => void;

  // Children
  children: React.ReactNode;
}

export function BaseModal({
  // Container
  open,
  onOpenChange,
  size = 'md',
  fixedHeight,
  scrollable,
  footerless = false,
  headerExtra,
  
  // Header
  title,
  description,
  icon,
  mode,
  editingName,

  // Footer & Stepper
  onCancel,
  onSubmit,
  isLoading,
  submitLabel,
  cancelLabel,
  currentStep,
  totalSteps,
  onNext,
  onBack,
  canAdvance,

  // Children
  children
}: BaseModalProps) {
  // Resolve base container classes based on fixedHeight vs standard scroll
  const isFixed = !!fixedHeight;
  
  const contentClasses = cn(
    MODAL_SIZES[size],
    isFixed 
      ? `flex flex-col p-0 gap-0 overflow-hidden ${fixedHeight}`
      : "p-0 gap-0 overflow-hidden" // We apply p-0 and gap-0 to the Content and manage internal paddings
  );

  const bodyClasses = cn(
    "p-6", // Internal padding restored
    isFixed 
      ? "flex-1 overflow-y-auto" 
      : scrollable 
        ? "overflow-y-auto max-h-[75vh]" 
        : ""
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={contentClasses}>
        <ModalHeader 
          title={title}
          description={description}
          icon={icon}
          mode={mode}
          editingName={editingName}
        />
        
        {headerExtra}
        
        <div className={bodyClasses}>
          {children}
        </div>

        {!footerless && (
          <ModalFooter 
            onCancel={onCancel}
            onSubmit={onSubmit}
            isLoading={isLoading}
            submitLabel={submitLabel}
            cancelLabel={cancelLabel}
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={onNext}
            onBack={onBack}
            canAdvance={canAdvance}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
