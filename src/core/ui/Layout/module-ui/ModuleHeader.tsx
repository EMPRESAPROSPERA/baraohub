import React from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { cn } from "@/core/ui/utils";
import { useNavigate } from "react-router-dom";

interface ModuleHeaderProps {
  /** Título principal do módulo (ex: Estoque & Produtos) */
  title: string;
  /** Subtítulo ou descrição (ex: Gestão de Madeiras) */
  subtitle?: string;
  /** Ícone principal */
  icon?: React.ElementType;
  /** Link para voltar (padrão: '/home') */
  backLink?: string;
  /** Conteúdo central (geralmente as abas) */
  children?: React.ReactNode;
  /** Conteúdo extra à direita (se necessário) */
  rightContent?: React.ReactNode;
  /** Largura do sidebar lateral para alinhamento da linha divisória */
  sidebarWidth?: number;
  className?: string;
}

/**
 * Cabeçalho padrão para módulos.
 * Inclui navegação de voltar, título, ícone e área para abas.
 * Possui efeito glassmorphism (muted/40 + backdrop-blur).
 */
export function ModuleHeader({
  title,
  subtitle,
  icon: Icon,
  backLink = "/home",
  children,
  rightContent,
  sidebarWidth,
  className
}: ModuleHeaderProps) {
  const navigate = useNavigate();
  const hasSidebar = sidebarWidth !== undefined;

  return (
    <div className={cn(
      "flex-shrink-0 px-4 pt-3 pb-0 border-b border-border bg-muted/20 backdrop-blur-md relative min-h-[60px] flex items-end justify-center z-10",
      className
    )}>
      {/* Left: Back Button & Title (Absolute) */}
      <div className={cn(
        "absolute top-1/2 -translate-y-[calc(50%-1px)] flex items-center transition-all duration-300",
        hasSidebar ? "left-0" : "left-4 gap-2"
      )}>
        {hasSidebar ? (
          <>
            <div style={{ width: sidebarWidth }} className="flex justify-center items-center shrink-0">
               <Button
                variant="ghost"
                size="icon"
                className="rounded-full h-8 w-8 hover:bg-muted/50"
                onClick={() => navigate(backLink)}
                title="Voltar"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </div>
            
            <div className="h-8 w-px bg-border/50 hidden md:block shrink-0" />
            
            <div className="flex items-center gap-2 pl-4">
              {Icon && (
                <div className="p-1.5 bg-primary/10 rounded-lg">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
              )}
              <div className="flex flex-col">
                <h1 className="text-sm font-bold mp-text-gradient leading-none">{title}</h1>
                {subtitle && (
                  <span className="text-xs text-muted-foreground mt-0.5">{subtitle}</span>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full h-8 w-8 hover:bg-muted/50"
              onClick={() => navigate(backLink)}
              title="Voltar"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            
            <div className="h-8 w-px bg-border/50 hidden md:block" />
            
            <div className="flex items-center gap-2">
              {Icon && (
                <div className="p-1.5 bg-primary/10 rounded-lg">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
              )}
              <div className="flex flex-col">
                <h1 className="text-sm font-bold mp-text-gradient leading-none">{title}</h1>
                {subtitle && (
                  <span className="text-xs text-muted-foreground mt-0.5">{subtitle}</span>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Center: Tabs List Slot */}
      {children}
      
      {/* Right Content */}
      {rightContent && (
        <div className="absolute right-4 top-1/2 -translate-y-[calc(50%-1px)]">
            {rightContent}
        </div>
      )}
    </div>
  );
}
