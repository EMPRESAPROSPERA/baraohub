/**
 * Company Selector
 * 
 * Seletor de empresas com indicadores visuais por tipo
 * Usa cores neutras quando a rota atual é global
 */

import React from 'react';
import { Button } from "@/core/ui/library/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/core/ui/library/tooltip";
import { Factory, Store } from 'lucide-react';
import { useRouteScope } from '@/core/hooks/useRouteScope';

interface Company {
  id: string;
  name: string;
  code: string;
}

interface CompanySelectorProps {
  companies: Company[];
  currentCompanyId?: string;
  onCompanyChange: (companyId: string) => void;
  isSidebarVisible?: boolean;
}

export function CompanySelector({
  companies,
  currentCompanyId,
  onCompanyChange,
  isSidebarVisible = false
}: CompanySelectorProps) {
  const { isGlobal } = useRouteScope();
  
  // Se a rota é global, não mostrar seletor (não há separação por empresa)
  if (isGlobal) {
    return null;
  }
  
  // Se não há empresas, não mostrar seletor
  if (!companies || companies.length === 0) {
    return null;
  }
  
  // Se há apenas uma empresa, mostrar apenas o nome (sem botões de seleção)
  if (companies.length === 1) {
    const company = companies[0];
    return (
      <div className="flex bg-white dark:bg-muted/30 rounded-md md:rounded-lg p-1 md:p-1.5 shadow-sm border border-border/30 dark:border-border/25 gap-1 md:gap-1.5 items-center">
        <span className="text-xs md:text-sm text-muted-foreground font-medium px-3 xl:px-6">
          {company.name}
        </span>
      </div>
    );
  }
  // Classes dinâmicas baseadas em se a sidebar está visível
  // Se sidebar fechada: mostrar nomes em MD+ (768px+) - aproveita espaço disponível
  // Se sidebar aberta: mostrar nomes apenas em XL+ (1280px+) - telas grandes
  const textClass = isSidebarVisible ? 'hidden xl:inline-block' : 'hidden md:inline-block';
  // Gap do flex container cuida do espaçamento entre ícone e texto
  // Mobile: gap-1 (0.25rem = 4px) | MD+: gap-2.5 (0.625rem = 10px)
  const gapClass = 'gap-1 md:gap-2.5';
  const paddingClass = isSidebarVisible ? 'px-3 xl:px-6' : 'px-4 md:px-6';
  const fontSizeClass = isSidebarVisible ? 'text-xs xl:text-sm' : 'text-xs md:text-sm';

  return (
    <TooltipProvider>
      <div className="flex bg-white dark:bg-muted/30 rounded-md md:rounded-lg p-1 md:p-1.5 shadow-sm border border-border/30 dark:border-border/25 gap-1 md:gap-1.5">
        {companies.map((company) => {
          const isSelected = currentCompanyId === company.id;
          const isMoveis = company.code === 'MOVEIS';
          const isMadeiras = company.code === 'MADEIRAS';
          
          return (
            <Tooltip key={company.id}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onCompanyChange(company.id);
                  }}
                  className={`flex items-center justify-center ${gapClass} transition-all rounded-md md:rounded-lg h-6 md:h-9 ${paddingClass} ${fontSizeClass} font-medium ${
                    // Se for rota global, usar APENAS cores neutras (sem cores de empresa)
                    isGlobal
                      ? isSelected
                        ? "!bg-muted !text-foreground border border-border shadow-sm"
                        : "!text-muted-foreground hover:!bg-muted/50 hover:!text-foreground"
                      : isSelected
                        ? isMoveis
                          ? "bg-gradient-to-r from-[hsl(217,91%,60%)] to-[hsl(270,91%,65%)] text-white hover:from-[hsl(217,91%,55%)] hover:to-[hsl(270,91%,60%)] shadow-md hover:shadow-lg"
                          : isMadeiras
                          ? "bg-gradient-to-r from-[hsl(142,76%,36%)] to-[hsl(180,70%,40%)] text-white hover:from-[hsl(142,76%,32%)] hover:to-[hsl(180,70%,36%)] shadow-md hover:shadow-lg"
                          : "bg-gradient-to-r from-primary to-primary-gradient text-white shadow-md"
                        : isMoveis
                        ? "text-foreground dark:text-foreground/90 hover:bg-[hsl(217,91%,60%)]/10 dark:hover:bg-[hsl(217,91%,60%)]/20 hover:text-[hsl(217,91%,60%)] dark:hover:text-[hsl(217,91%,70%)]"
                        : isMadeiras
                        ? "text-foreground dark:text-foreground/90 hover:bg-[hsl(142,76%,36%)]/10 dark:hover:bg-[hsl(142,76%,36%)]/20 hover:text-[hsl(142,76%,36%)] dark:hover:text-[hsl(142,76%,45%)]"
                        : "text-foreground dark:text-foreground/90 hover:bg-primary/10 dark:hover:bg-primary/20 hover:text-primary"
                  }`}
                  style={isGlobal ? {
                    // Forçar cores neutras via inline style quando global
                    ...(isSelected ? {
                      backgroundColor: 'var(--muted)',
                      color: 'var(--foreground)',
                    } : {
                      color: 'var(--muted-foreground)',
                    })
                  } : undefined}
                >
                  {/* Em rotas globais, sempre usar ícone neutro (Store) sem cores específicas */}
                  {isGlobal ? (
                    <Store className="w-4 h-4 md:w-5 md:h-5 flex-shrink-0" style={{ color: isSelected ? 'var(--foreground)' : 'var(--muted-foreground)' }} />
                  ) : isMoveis ? (
                    <Store className="w-4 h-4 md:w-5 md:h-5 flex-shrink-0" />
                  ) : isMadeiras ? (
                    <Factory className="w-4 h-4 md:w-5 md:h-5 flex-shrink-0" />
                  ) : (
                    <Store className="w-4 h-4 md:w-5 md:h-5 flex-shrink-0" />
                  )}
                  <span 
                    className={`${textClass} whitespace-nowrap`}
                    style={isGlobal ? { color: isSelected ? 'var(--foreground)' : 'var(--muted-foreground)' } : undefined}
                  >
                    {company.name}
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="bg-card dark:bg-card border-border dark:border-border/60">
                <p className="text-xs font-medium text-foreground dark:text-foreground">{company.name}</p>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
















