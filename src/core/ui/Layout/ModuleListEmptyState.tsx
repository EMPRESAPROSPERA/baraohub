
import React from 'react';
import { Button } from "@/core/ui/library/button";
import { Plus, LucideIcon, FileText } from "lucide-react";
import { cn } from "@/core/ui/utils";

interface ModuleListEmptyStateProps {
  /**
   * Title of the empty state
   */
  title: string;
  
  /**
   * Description message
   */
  description: string;
  
  /**
   * Icon to display (lucide-react component)
   */
  icon?: LucideIcon;
  
  /**
   * Action button text
   */
  actionLabel?: string;
  
  /**
   * Action handler
   */
  onAction?: () => void;

  /**
   * Whether to show the action button
   */
  showAction?: boolean;

  /**
   * Custom class name
   */
  className?: string;
}

export function ModuleListEmptyState({
  title,
  description,
  icon: Icon = FileText,
  actionLabel = "Criar Novo",
  onAction,
  showAction = true,
  className
}: ModuleListEmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center h-full p-8 text-center space-y-4 min-h-[400px]", className)}>
      <div className="p-4 bg-muted/30 rounded-full border border-border/50">
        <Icon className="h-10 w-10 text-muted-foreground/50" />
      </div>
      <div className="space-y-1 max-w-sm">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      {showAction && onAction && (
        <Button 
          onClick={onAction} 
          className="mt-2 font-semibold shadow-sm"
        >
          <Plus className="mr-2 h-4 w-4" />
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
