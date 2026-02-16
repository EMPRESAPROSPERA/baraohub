import React from "react";
import { cn } from "@/core/ui/utils";
import { LucideIcon } from "lucide-react";

interface PanelHeaderProps {
  title: React.ReactNode;
  icon?: LucideIcon;
  actions?: React.ReactNode;
  variant?: 'default' | 'subtle' | 'outline';
  className?: string;
}

/**
 * Standardized Header for Panels and Sections.
 * Implements the h-10, bg-muted/30 standard.
 */
export function PanelHeader({
  title,
  icon: Icon,
  actions,
  variant = 'default',
  className
}: PanelHeaderProps) {
  return (
    <div className={cn(
      "h-10 px-6 flex items-center justify-between border-b shadow-sm backdrop-blur-sm animate-in fade-in slide-in-from-top-1 duration-300",
      variant === 'default' && "bg-muted/30 border-border/40",
      variant === 'subtle' && "bg-muted/10 border-border/20 shadow-none",
      variant === 'outline' && "bg-background border-border shadow-none",
      className
    )}>
      <div className="flex items-center gap-2">
        {Icon && <Icon className="h-4 w-4 text-primary/80" />}
        <h3 className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/80">
          {title}
        </h3>
      </div>
      
      {actions && (
        <div className="flex items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
