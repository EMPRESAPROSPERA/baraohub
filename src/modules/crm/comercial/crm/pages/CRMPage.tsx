/**
 * CRM Page - Módulo em manutenção
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Construction } from "lucide-react";

const CRMPage = () => {
  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Construction className="h-5 w-5 text-yellow-500" />
            CRM - Em Manutenção
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            O módulo CRM está temporariamente em manutenção. 
            Por favor, aguarde enquanto implementamos melhorias.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default CRMPage;
