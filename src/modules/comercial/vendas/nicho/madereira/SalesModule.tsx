
import React from 'react';
import QuotationModule from './components/QuotationModule';
import { WoodQuotationModule } from './components/WoodQuotationModule';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Alert, AlertDescription, AlertTitle } from "@/core/ui/library/alert";
import { Info } from 'lucide-react';

export const SalesModule = () => {
  const { data: companyScopeData, isLoading } = useCompanyScope();

  if (isLoading) {
    return <div>Carregando módulo de vendas...</div>;
  }

  // Lógica de seleção do sub-módulo (Móveis vs Madeiras)
  // Isso é específico do nicho e "Lumber" (Madeireira/Varejo Físico)
  // O Nicho "Broker" terá sua própria lógica (ex: apólices)
  
  // Se não tiver company code, assume Madeiras (padrão) ou exibe erro?
  const isFurniture = companyScopeData?.companyCode === "MOVEIS";
  
  return (
    <div className="space-y-6">
       <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/20">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-medium text-blue-900 dark:text-blue-100">
                Módulo de Vendas (Lumber)
              </h3>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Modo Ativo: {isFurniture ? 'Móveis & Planejados' : 'Madeiras & Compesados'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {isFurniture ? <QuotationModule /> : <WoodQuotationModule />}
    </div>
  );
};
