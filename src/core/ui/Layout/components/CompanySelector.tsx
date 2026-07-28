/**
 * Company Selector
 * 
 * Seletor de empresas com indicadores visuais por tipo
 * Usa cores neutras quando a rota atual é global
 */

import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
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

  const currentCompany = companies.find((company) => company.id === currentCompanyId);
  const isMoveisSelected = currentCompany?.code === 'MOVEIS';

  if (isMoveisSelected) {
    return (
      <div className="min-w-[140px] md:min-w-[180px]">
        <select
          aria-label="Selecionar empresa"
          value={currentCompanyId ?? ""}
          onChange={(event) => onCompanyChange(event.target.value)}
          className={`h-8 w-full rounded-md border bg-background px-3 text-xs font-medium md:h-9 md:text-sm ${
            "border-blue-500/30 bg-blue-500/5 text-blue-700 dark:text-blue-400"
          }`}
        >
          {companies.map((company) => (
            <option key={company.id} value={company.id}>{company.name}</option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="min-w-[140px] md:min-w-[180px]">
      <Select value={currentCompanyId} onValueChange={onCompanyChange}>
        <SelectTrigger className={`h-8 md:h-9 text-xs md:text-sm font-medium transition-all ${
          isGlobal 
            ? "border-border/60 bg-background/50" 
            : currentCompanyId && companies.find(c => c.id === currentCompanyId)?.code === 'MADEIRAS'
              ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400 focus:ring-emerald-500/20"
              : currentCompanyId && companies.find(c => c.id === currentCompanyId)?.code === 'MOVEIS'
                ? "border-blue-500/30 bg-blue-500/5 text-blue-700 dark:text-blue-400 focus:ring-blue-500/20"
                : "border-primary/30 bg-primary/5 text-primary focus:ring-primary/20"
        }`}>
          <div className="flex items-center gap-2 truncate">
            <SelectValue placeholder="Selecione a empresa" />
          </div>
        </SelectTrigger>
        <SelectContent align="end">
          {companies.map((company) => {
            const isMoveis = company.code === 'MOVEIS';
            const isMadeiras = company.code === 'MADEIRAS';
            
            return (
              <SelectItem key={company.id} value={company.id} className="cursor-pointer focus:ring-0 focus:outline-none border-0 ring-0 focus:border-0 focus:shadow-none transition-none">
                <div className="flex items-center gap-2">
                  {isGlobal ? (
                    <Store className="w-3.5 h-3.5 opacity-50" />
                  ) : isMadeiras ? (
                    <Factory className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : isMoveis ? (
                    <Store className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <Store className="w-3.5 h-3.5 text-primary" />
                  )}
                  <span>{company.name}</span>
                </div>
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
}















