/**
 * Company Selector
 * 
 * Seletor de empresas com indicadores visuais por tipo
 */

import React from 'react';
import { Button } from "@/core/ui/library/button";
import { Store, Factory } from 'lucide-react';

interface Company {
  id: string;
  name: string;
  code: string;
}

interface CompanySelectorProps {
  companies: Company[];
  currentCompanyId?: string;
  onCompanyChange: (companyId: string) => void;
}

export function CompanySelector({
  companies,
  currentCompanyId,
  onCompanyChange
}: CompanySelectorProps) {
  return (
    <div className="flex bg-white dark:bg-muted/30 rounded-lg p-1 shadow-sm border border-border/30 dark:border-border/25">
      {companies.map((company) => {
        const isSelected = currentCompanyId === company.id;
        const isMoveis = company.code === 'MOVEIS';
        const isMadeiras = company.code === 'MADEIRAS';
        
        return (
          <Button
            key={company.id}
            variant="ghost"
            size="sm"
            onClick={() => {
              console.log('[CompanySelector] 🔥 Mudando para:', company.name, '- ID:', company.id);
              onCompanyChange(company.id);
            }}
            className={`flex items-center space-x-2 transition-all rounded-lg ${
              isSelected
                ? isMoveis
                  ? "!bg-gradient-to-r !from-[hsl(217,91%,60%)] !to-[hsl(270,91%,65%)] text-white hover:!from-[hsl(217,91%,55%)] hover:!to-[hsl(270,91%,60%)] shadow-md hover:shadow-lg"
                  : isMadeiras
                  ? "!bg-gradient-to-r !from-[hsl(142,76%,36%)] !to-[hsl(180,70%,40%)] text-white hover:!from-[hsl(142,76%,32%)] hover:!to-[hsl(180,70%,36%)] shadow-md hover:shadow-lg"
                  : "!bg-gradient-to-r !from-primary !to-primary-gradient text-white shadow-md"
                : isMoveis
                ? "text-foreground dark:text-foreground/90 hover:!bg-[hsl(217,91%,60%)]/10 dark:hover:!bg-[hsl(217,91%,60%)]/20 hover:text-[hsl(217,91%,60%)] dark:hover:text-[hsl(217,91%,70%)]"
                : isMadeiras
                ? "text-foreground dark:text-foreground/90 hover:!bg-[hsl(142,76%,36%)]/10 dark:hover:!bg-[hsl(142,76%,36%)]/20 hover:text-[hsl(142,76%,36%)] dark:hover:text-[hsl(142,76%,45%)]"
                : "text-foreground dark:text-foreground/90 hover:!bg-primary/10 dark:hover:!bg-primary/20 hover:text-primary"
            }`}
          >
            {isMoveis ? <Store className="w-4 h-4" /> : isMadeiras ? <Factory className="w-4 h-4" /> : <Store className="w-4 h-4" />}
            <span className="hidden lg:inline">{company.name}</span>
          </Button>
        );
      })}
    </div>
  );
}
















