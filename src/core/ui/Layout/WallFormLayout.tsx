
import React from 'react';
import { cn } from "@/core/ui/utils";
import { Button } from "@/core/ui/library/button";

interface WallSectionProps {
    title: string;
    children: React.ReactNode;
    className?: string;
    contentClassName?: string; // Kept for edge cases but variant is preferred
    variant?: 'default' | 'flush';
}

export function WallSection({ title, children, className, contentClassName, variant = 'default' }: WallSectionProps) {
    return (
        <div className={cn(
            "relative group rounded-xl border bg-gradient-to-br from-background via-muted/20 to-muted/40 mb-4 last:mb-0", 
            variant === 'default' && "p-1",
            variant === 'flush' && "p-0 overflow-hidden",
            className
        )}>
             <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-xl pointer-events-none" />
             <div className={cn(
                 "relative",
                 variant === 'default' && "p-5",
                 variant === 'flush' && "p-0",
                 contentClassName
             )}>
                 <div className={cn(
                     "absolute left-4 px-2 bg-background text-xs font-semibold text-muted-foreground uppercase tracking-widest border rounded-md shadow-sm z-10",
                     variant === 'default' && "-top-3",
                     variant === 'flush' && "top-4 left-4 bg-background/90 backdrop-blur-sm"
                 )}>
                     {title}
                 </div>
                 <div className={cn(
                     variant === 'default' && "mt-1",
                     variant === 'flush' && "mt-0"
                 )}>
                    {children}
                 </div>
             </div>
        </div>
    );
}

interface WallFooterProps {
    onCancel: () => void;
    isEditing: boolean;
    submitLabel?: string;
    cancelLabel?: string;
    isValid?: boolean;
    isLoading?: boolean;
}

export function WallFooter({ onCancel, isEditing, submitLabel, cancelLabel = "Cancelar", isValid = true, isLoading = false }: WallFooterProps) {
    return (
        <div className="flex justify-between items-center gap-3 p-4 border-t bg-background flex-shrink-0 z-10 shadow-[0_-5px_15px_-10px_rgba(0,0,0,0.1)]">
            <Button variant="ghost" type="button" onClick={onCancel} disabled={isLoading} className="h-10 px-6 text-muted-foreground hover:bg-muted">
                {cancelLabel}
            </Button>
            <Button type="submit" disabled={!isValid || isLoading} className="h-10 bg-gradient-brand text-primary-foreground border-0 hover:opacity-90 min-w-32 shadow-md hover:shadow-lg transition-all font-semibold px-6">
                {isLoading ? "Salvando..." : (submitLabel || (isEditing ? 'Salvar Alterações' : 'Criar Produto'))}
            </Button>
      </div>
    );
}
