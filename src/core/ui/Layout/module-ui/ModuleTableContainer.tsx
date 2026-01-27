import React from "react";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { cn } from "@/core/ui/utils";

interface ModuleTableContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/**
 * Container padrão para tabelas de dados.
 * Implementa:
 * - Fundo branco/background
 * - Bordas arredondadas no fundo
 * - ScrollArea com altura restrita (flex-1)
 * - Estilos globais para a tabela filha (cabeçalhos sticky, zebra stripes) via CSS/classes.
 */
export function ModuleTableContainer({ children, className, ...props }: ModuleTableContainerProps) {
  return (
    <div 
      className={cn(
        "flex-1 min-h-0 flex flex-col border border-border/50 border-t-0 rounded-b-lg overflow-hidden bg-background shadow-sm",
        className
      )} 
      {...props}
    >
      <ScrollArea className="flex-1">
        {/* Wrapper interno para garantir que estilos sticky funcionem */}
        <div className="h-full w-full">
           {children}
        </div>
      </ScrollArea>
    </div>
  );
}
