
import React from 'react';
import { cn } from "@/core/ui/utils";

export interface ModuleListContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function ModuleListContent({ children, className, ...props }: ModuleListContentProps) {
  return (
    <div 
      className={cn(
        "flex-1 min-h-0 flex flex-col border border-border/40 border-t-0 rounded-br-lg overflow-hidden bg-background", 
        className
      )} 
      {...props}
    >
      {children}
    </div>
  );
}
