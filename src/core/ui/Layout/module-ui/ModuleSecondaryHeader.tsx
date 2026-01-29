import React from "react";
import { Card, CardHeader } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { TabsList } from "@/core/ui/library/tabs";
import { cn } from "@/core/ui/utils";

interface ModuleSecondaryHeaderProps {
  /** As abas secundárias (TabsList) */
  children: React.ReactNode;
  /** Ação principal (botão 'CadastrarProduto' geralmente) */
  action?: React.ReactNode;
  className?: string;
}

/**
 * Cabeçalho secundário para sub-navegação dentro de uma aba principal.
 * Ex: Dentro da aba 'Catálogo', ter abas 'Produtos', 'Categorias', 'Tags'.
 * Também hospeda o botão de ação principal (Desktop apenas, Mobile é tratado separado ou adaptado).
 */
export function ModuleSecondaryHeader({ children, action, className }: ModuleSecondaryHeaderProps) {
  return (
    <div className={cn(
      "w-full border-b border-border/30 bg-muted/5 backdrop-blur-md shrink-0 mb-0 relative min-h-[48px] flex items-center justify-center px-4",
      className
    )}>
      {/* Tabs Container - Centro Absoluto */}
      <div className="flex-1 flex justify-center overflow-hidden">
        <TabsList className="bg-transparent h-auto p-0 gap-4 flex justify-center overflow-x-auto no-scrollbar pt-1">
           {children}
        </TabsList>
      </div>

      {/* Action Area - Flutuando à Direita para não empurrar o centro */}
      {action && (
        <div className="absolute right-4 top-1/2 -translate-y-1/2 hidden md:flex items-center">
           {action}
        </div>
      )}
    </div>
  );
}
