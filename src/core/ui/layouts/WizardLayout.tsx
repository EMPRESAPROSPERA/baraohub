import React from 'react';
import { cn } from "@/core/ui/utils";
import { Check, ChevronRight, ChevronLeft, X, Package } from "lucide-react";
import { Button } from "@/core/ui/library/button";

export interface WizardStep {
    id: string;
    title: string;
    description?: string;
    icon?: React.ElementType;
}

interface WizardLayoutProps {
    title: string;
    sku?: string;
    headerIcon?: React.ElementType;
    steps: WizardStep[];
    currentStep: number;
    completedSteps?: number[];
    onStepClick?: (index: number) => void;
    children: React.ReactNode;
    
    // Actions
    onNext?: () => void;
    onPrevious?: () => void;
    onCancel?: () => void;
    onFinish?: () => void;
    
    // State
    isFirstStep?: boolean;
    isLastStep?: boolean;
    isLoading?: boolean;
    isNextDisabled?: boolean;
    nextLabel?: string;
    finishLabel?: string;
    cancelLabel?: string;
    subTitle?: React.ReactNode;
}

export const WizardLayout: React.FC<WizardLayoutProps> = ({
    title,
    sku,
    headerIcon: HeaderIcon = Package,
    steps,
    currentStep,
    completedSteps,
    onStepClick,
    children,
    onNext,
    onPrevious,
    onCancel,
    onFinish,
    isFirstStep = false,
    isLastStep = false,
    isLoading = false,
    isNextDisabled = false,
    nextLabel = "Próximo",
    finishLabel = "Concluir",
    cancelLabel = "Cancelar",
    subTitle
}) => {
    
    // Calculate progress percentage
    const progress = ((currentStep + 1) / steps.length) * 100;

    return (
        <div className="flex flex-col h-full bg-background transition-all duration-300">
            {/* HEADER */}
            <header className="flex-none border-b bg-background z-10">
                {/* LINE 1: Info & Controls */}
                <div className="flex items-center justify-between px-6 py-4">
                    <h2 className="tracking-tight text-xl font-bold text-foreground flex items-center gap-4">
                        <span className="flex items-center gap-2">
                             <HeaderIcon className="h-5 w-5 text-primary" />
                             {title}
                             {sku && (
                                <span className="font-mono text-muted-foreground font-normal ml-2 text-base">
                                    {sku}
                                </span>
                             )}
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
                                                idx <= currentStep ? "bg-primary w-4" : "bg-muted w-4"
                                            )}
                                        />
                                    ))}
                                </div>
                                <span className="text-xs font-medium text-muted-foreground ml-2">
                                    Passo {currentStep + 1} de {steps.length}: {steps[currentStep].title}
                                </span>
                            </div>
                        </div>
                    </h2>

                    {onCancel && (
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={onCancel}
                            className="h-10 w-10 rounded-xl hover:bg-accent/50"
                        >
                            <X className="h-5 w-5" />
                        </Button>
                    )}
                </div>

                {subTitle && (
                    <div className="px-6 pb-4 pt-0 -mt-2">
                        {typeof subTitle === 'string' ? (
                            <p className="text-sm text-muted-foreground">{subTitle}</p>
                        ) : (
                            subTitle
                        )}
                    </div>
                )}
                
                {/* LINE 2: Thin Progress Bar (Original Visual) */}
                <div className="h-[3px] w-full bg-muted overflow-hidden">
                    <div 
                        className="h-full bg-primary transition-all duration-500 ease-out shadow-[0_0_8px_rgba(var(--primary),0.5)]"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                {/* LINE 3: Horizontal Stepper Labels */}
                <div className="flex-none bg-muted/5 border-t py-2 px-6 overflow-x-auto hidden sm:block">
                    <div className="flex items-center justify-center gap-12 max-w-4xl mx-auto">
                        {steps.map((step, index) => {
                                    const isCompleted = completedSteps ? completedSteps.includes(index) : index < currentStep;
                                    const isCurrent = index === currentStep;
                                    
                                    return (
                                        <div 
                                            key={step.id} 
                                            className={cn(
                                                "flex items-center gap-3 transition-all duration-300 group",
                                                isCurrent ? "text-primary font-bold scale-105" : 
                                                isCompleted ? "text-muted-foreground opacity-80" : "text-muted-foreground/30",
                                                onStepClick ? "cursor-pointer" : "cursor-default text-xs"
                                            )}
                                            onClick={() => {
                                                if (onStepClick) {
                                                    onStepClick(index);
                                                }
                                            }}
                                        >
                                    <div className={cn(
                                        "flex items-center justify-center w-6 h-6 rounded-full border text-[10px] transition-all duration-300",
                                        isCompleted ? "bg-primary border-primary text-primary-foreground" :
                                        isCurrent ? "border-primary text-primary bg-background shadow-[0_0_10px_rgba(var(--primary),0.2)]" :
                                        "border-muted-foreground/20 bg-muted/5"
                                    )}>
                                        {isCompleted ? <Check className="w-3 h-3" /> : (index + 1)}
                                    </div>
                                    <span className="text-[11px] font-semibold uppercase tracking-widest whitespace-nowrap">{step.title}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </header>

            {/* CONTENT AREA */}
            <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
                {children}
            </main>

            {/* FOOTER */}
            <footer className="flex-none p-3 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="flex items-center justify-between w-full mx-auto">
                    <div>
                         {onCancel && (
                             <Button variant="ghost" type="button" onClick={onCancel}>
                                 {cancelLabel}
                             </Button>
                         )}
                    </div>
                    
                    <div className="flex items-center gap-3">
                        {!isFirstStep && onPrevious && (
                            <Button variant="outline" type="button" onClick={onPrevious}>
                                <ChevronLeft className="mr-1 h-4 w-4" />
                                Voltar
                            </Button>
                        )}
                        
                        {!isLastStep ? (
                             <Button onClick={onNext} type="button" disabled={isNextDisabled}>
                                {nextLabel}
                                <ChevronRight className="ml-1 h-4 w-4" />
                            </Button>
                        ) : (
                            <Button onClick={onFinish} disabled={isLoading} type="button">
                                {isLoading ? "Salvando..." : finishLabel}
                                {isLoading && <div className="ml-2 h-4 w-4 animate-spin border-2 border-current border-t-transparent rounded-full" />}
                            </Button>
                        )}
                    </div>
                </div>
            </footer>
        </div>
    );
};
