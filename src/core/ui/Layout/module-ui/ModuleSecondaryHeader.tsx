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
    <Card className={cn("border-0 shadow-none bg-muted/10 overflow-hidden shrink-0 mb-0 rounded-none border-t-0", className)}>
      <CardHeader className="px-4 pt-3 pb-0 border-b border-border/30 bg-transparent relative">
        <div className="flex flex-col md:flex-row items-end justify-center w-full min-h-[44px]">
          {/* Tabs Container */}
          <TabsList className="bg-transparent h-auto p-0 gap-4 w-full md:w-auto flex justify-start">
             {children}
          </TabsList>

          {/* Right Corner Action (Desktop) */}
          {action && (
            <div className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2">
               {action}
            </div>
          )}
        </div>
      </CardHeader>
    </Card>
  );
}
