import React from "react";
import { cn } from "@/core/ui/utils";

interface ModuleContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/**
 * Container principal para módulos do sistema.
 * Implementa o efeito de card flutuante com sombra, bordas e altura calculada.
 */
export function ModuleContainer({ children, className, ...props }: ModuleContainerProps) {
  return (
    <div 
      className={cn(
        "flex-1 min-h-0 bg-background mx-4 my-4 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border",
        className
      )} 
      {...props}
    >
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {children}
      </div>
    </div>
  );
}
